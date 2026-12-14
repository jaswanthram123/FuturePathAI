package com.futurepath;
import java.util.*;
import java.util.concurrent.*;
import java.net.*;
import java.net.http.*;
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
class Shares {
 private final Workspace workspace;
 private final java.security.SecureRandom random=new java.security.SecureRandom();
 Shares(Workspace workspace){this.workspace=workspace;}
 static byte[] digest(String token) throws Exception{
   return java.security.MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.US_ASCII));
 }
 @PostMapping("/shares") Map<String,Object> create(JwtAuthenticationToken auth,@RequestBody JsonNode body)throws Exception{
   UUID user=workspace.owner(auth);
   if(!body.path("consent").asBoolean(false))throw Workspace.fail(400);
   workspace.quota(user,"sim",workspace.sim);
   var result=workspace.mapper.readTree(workspace.call("simulate",body.path("decision")));
   List<Double> scores=new ArrayList<>();
   for(JsonNode row:result.path("rows"))scores.add(row.path("score").asDouble());
   byte[] bytes=new byte[32];random.nextBytes(bytes);
   String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
   UUID id=UUID.randomUUID();
   workspace.db.update("delete from fp.shares where expires<now()");
   workspace.db.update("insert into fp.shares (id,owner,snapshot,digest,expires) values(?,?,?::jsonb,?,now()+interval '24 hours')",id,user,workspace.mapper.writeValueAsString(Map.of("scores",scores)),digest(token));
   return Map.of("id",id,"token",token);
 }
 @GetMapping("/shares") List<Map<String,Object>> mine(JwtAuthenticationToken auth){
   return workspace.db.queryForList("select id,expires from fp.shares where owner=? and expires>now() order by expires desc",workspace.owner(auth));
 }
 @DeleteMapping("/shares/{id}") void revoke(JwtAuthenticationToken auth,@PathVariable UUID id){
   if(workspace.db.update("delete from fp.shares where owner=? and id=?",workspace.owner(auth),id)==0)throw Workspace.fail(404);
 }
 @PostMapping("/shared") ResponseEntity<JsonNode> publicView(@RequestBody Map<String,String> request)throws Exception{
   String token=request.getOrDefault("token","");
   if(!token.matches("[A-Za-z0-9_-]{43}"))throw Workspace.fail(404);
   return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(workspace.read("select snapshot::text from fp.shares where digest=? and expires>now()",digest(token)));
 }
}
