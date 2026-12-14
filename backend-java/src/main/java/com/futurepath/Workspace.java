package com.futurepath;
import java.util.*;
import java.util.concurrent.*;
import java.net.*;
import java.net.http.*; import java.net.http.HttpRequest;
import java.time.*;
import java.io.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.context.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.*;

@RestController @RequestMapping("/api/v1")
public class Workspace {
 final JdbcTemplate db;
 final ObjectMapper mapper;
 final HttpClient client=HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).connectTimeout(Duration.ofSeconds(4)).build();
 final ThreadPoolExecutor queue=new ThreadPoolExecutor(1,1,0,TimeUnit.SECONDS,new ArrayBlockingQueue<>(12));
 @Value("${ENGINE_KEY}") String key;
 @Value("${ENGINE_URL:http://127.0.0.1:8000}") String engine;
 @Value("${SUPABASE_URL:}") String url;
 @Value("${SUPABASE_SERVICE_KEY:}") String service;
 @Value("${LOCAL_MODE:false}") boolean local;
 @Value("${DAILY_SIM:60}") int sim;
 @Value("${DAILY_AI:40}") int ai;
 static final String K="/{kind:decisions|goals|reports|notifications|trees|conversations|drafts|preferences|runs|outcomes|templates}";
 static final UUID sandbox=new UUID(0,1);
 Workspace(JdbcTemplate db,ObjectMapper mapper){this.db=db;this.mapper=mapper;}
 @jakarta.annotation.PostConstruct void recover(){
   if(key.length()<32)throw new IllegalStateException("ENGINE_KEY needs 32 characters");
   db.update("update fp.jobs set state='FAILED' where state in ('PENDING','RUNNING')");
 }
 @jakarta.annotation.PreDestroy void stop(){queue.shutdownNow();}
 static ResponseStatusException fail(int code){return new ResponseStatusException(HttpStatus.valueOf(code));}
 UUID owner(JwtAuthenticationToken auth){
   if(!local&&auth==null)throw fail(401);
   UUID id=local?sandbox:UUID.fromString(auth.getToken().getSubject());
   db.update("insert into fp.profiles(owner) values (?) on conflict do nothing",id);
   return id;
 }
 void quota(UUID id,String task,int max){
   if(db.update("insert into fp.usage(owner,task,calls) values(?,?,1) on conflict(owner,day,task) do update set calls=fp.usage.calls+1 where fp.usage.calls<?",id,task,max)==0)throw fail(429);
 }
 JsonNode read(String sql,Object... params){
   List<String> rows=db.queryForList(sql,String.class,params);
   if(rows.isEmpty())throw fail(404);
   return mapper.readTree(rows.getFirst());
 }
 @GetMapping("/profile") JsonNode profile(JwtAuthenticationToken a){return read("select details::text from fp.profiles where owner=?",owner(a));}
 @PatchMapping("/profile") JsonNode profile(JwtAuthenticationToken a,@RequestBody JsonNode data){
   if(!data.isObject())throw fail(400);
   return read("update fp.profiles set details=details||?::jsonb,updated_at=now() where owner=? returning details::text",data.toString(),owner(a));
 }
 @GetMapping(K) List<JsonNode> list(JwtAuthenticationToken a,@PathVariable String kind,@RequestParam(defaultValue="0") int page){
   if(page<0||page>100000)throw fail(400);
   return db.queryForList("select (to_jsonb(i)-'owner')::text from fp.items i where owner=? and kind=? order by updated_at desc limit 50 offset ?",String.class,owner(a),kind,page*50).stream().map(s->mapper.readTree(s)).toList();
 }
 @GetMapping(K+"/{id}") JsonNode item(JwtAuthenticationToken a,@PathVariable String kind,@PathVariable UUID id){
   return read("select data::text from fp.items where owner=? and kind=? and id=?",owner(a),kind,id);
 }
 @PostMapping(K) @ResponseStatus(HttpStatus.CREATED) Map<String,UUID> create(JwtAuthenticationToken a,@PathVariable String kind,@RequestBody JsonNode data){
   if(!data.isObject())throw fail(400);
   UUID id=UUID.randomUUID(),u=owner(a);quota(u,"write",500);
   db.update("insert into fp.items(id,owner,kind,data) values(?,?,?,?::jsonb)",id,u,kind,data.toString());return Map.of("id",id);
 }
 @PostMapping("/decisions/{id}/duplicate") Map<String,UUID> copy(JwtAuthenticationToken a,@PathVariable UUID id){return create(a,"decisions",item(a,"decisions",id));}
 @RequestMapping(value=K+"/{id}",method={RequestMethod.PUT,RequestMethod.PATCH}) JsonNode update(JwtAuthenticationToken a,@PathVariable String kind,@PathVariable UUID id,@RequestBody JsonNode data,HttpServletRequest req){
   if(!data.isObject())throw fail(400);
   return read("update fp.items set updated_at=now(),data="+("PATCH".equals(req.getMethod())?"data||":"")+"?::jsonb where owner=? and kind=? and id=? returning data::text",data.toString(),owner(a),kind,id);
 }
 @DeleteMapping(K+"/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void delete(JwtAuthenticationToken a,@PathVariable String kind,@PathVariable UUID id){
   if(db.update("delete from fp.items where owner=? and kind=? and id=?",owner(a),kind,id)==0)throw fail(404);
 }
 @GetMapping("/export") Map<String,Object> export(JwtAuthenticationToken a){
   UUID u=owner(a);
   return Map.of("profile",profile(a),"records",read("select coalesce(jsonb_agg(to_jsonb(i)-'owner'),'[]')::text from fp.items i where owner=?",u),"jobs",read("select coalesce(jsonb_agg(to_jsonb(i)-'owner'),'[]')::text from fp.jobs i where owner=?",u));
 }
 @DeleteMapping("/account") void erase(JwtAuthenticationToken a)throws Exception{
   UUID u=owner(a);
   if(!local){
     if(service.isBlank())throw fail(503);
     var req=HttpRequest.newBuilder(URI.create(url+"/auth/v1/admin/users/"+u)).timeout(Duration.ofSeconds(12)).header("apikey",service).header("Authorization","Bearer "+service).DELETE().build();
     if(client.send(req,HttpResponse.BodyHandlers.discarding()).statusCode()/100!=2)throw fail(502);
   }
   db.update("delete from fp.profiles where owner=?",u);
   db.update("delete from fp.usage where owner=?",u);
 }
 byte[] call(String path,JsonNode data){
   try{
     var req=HttpRequest.newBuilder(URI.create(engine+"/"+path)).timeout(Duration.ofSeconds(40)).header("X-Engine-Key",key).header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(data.toString())).build();
     var res=client.send(req,HttpResponse.BodyHandlers.ofByteArray());
     if(res.statusCode()!=200)throw fail(res.statusCode()==422?422:502);
     return res.body();
   }catch(IOException|InterruptedException e){throw fail(503);}
 }
 @PostMapping("/demo") JsonNode demo(@RequestBody JsonNode body){
   quota(sandbox,"demo",300);return mapper.readTree(call("demo",body));
 }
 @PostMapping({"/ai/{task:parse-decision|chat|clarifications|explain}","/{task:finance|career|cities|pdf|simulate}"})
 ResponseEntity<byte[]> run(JwtAuthenticationToken a,@PathVariable String task,@RequestBody JsonNode data){
   boolean language=Set.of("parse-decision","chat","clarifications","explain").contains(task);
   quota(owner(a),language?"ai":"sim",language?ai:sim);
   return ResponseEntity.ok().contentType(task.equals("pdf")?MediaType.APPLICATION_PDF:MediaType.APPLICATION_JSON).body(call(task,data));
 }
 @PostMapping("/simulations") @ResponseStatus(HttpStatus.ACCEPTED) Map<String,UUID> submit(JwtAuthenticationToken a,@RequestBody JsonNode data){
   UUID u=owner(a),id=UUID.randomUUID();quota(u,"sim",sim);
   db.update("insert into fp.jobs(id,owner,state,request) values(?,?,'PENDING',?::jsonb)",id,u,data.toString());
   try{queue.execute(()->{
     if(db.update("update fp.jobs set state='RUNNING' where id=? and state='PENDING'",id)==0)return;
     try{
       String result=new String(call("simulate",data),java.nio.charset.StandardCharsets.UTF_8);
       db.update("update fp.jobs set result=?::jsonb,state='COMPLETED',updated_at=now() where id=? and state='RUNNING'",result,id);
     }catch(Exception e){db.update("update fp.jobs set state='FAILED' where id=? and state='RUNNING'",id);}
   });}catch(RejectedExecutionException e){db.update("update fp.jobs set state='FAILED' where id=?",id);throw fail(429);}
   return Map.of("id",id);
 }
 @GetMapping("/simulations/{id}") JsonNode job(JwtAuthenticationToken a,@PathVariable UUID id){
   return read("select (to_jsonb(j)-'owner')::text from fp.jobs j where owner=? and id=?",owner(a),id);
 }
 @DeleteMapping("/simulations/{id}") void cancel(JwtAuthenticationToken a,@PathVariable UUID id){
   if(db.update("update fp.jobs set state='CANCELLED' where owner=? and id=? and state in ('PENDING','RUNNING')",owner(a),id)==0)throw fail(404);
 }
 @GetMapping("/admin/metrics") Map<String,Object> metrics(JwtAuthenticationToken a){
   if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from fp.admins where owner=?)",Boolean.class,owner(a))))throw fail(403);
   return db.queryForMap("select count(*) as profiles,(select count(*) from fp.jobs) as simulations,(select coalesce(sum(calls),0) from fp.usage where day=current_date) as requests_today,(select count(*) from fp.jobs where state='FAILED') as failures from fp.profiles");
 }
 @ExceptionHandler(ResponseStatusException.class) ResponseEntity<?> error(ResponseStatusException e){
   int s=e.getStatusCode().value();return ResponseEntity.status(s).body(Map.of("error",switch(s){case 429->"Daily limit reached or queue busy.";case 422->"Review names, ranges and weights. At least one priority must be positive.";case 503->"Service unavailable. Check configuration.";default->"Request rejected ("+s+").";}));
 }
}


