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

@org.springframework.boot.autoconfigure.SpringBootApplication
public class Application {
 public static void main(String[] args){org.springframework.boot.SpringApplication.run(Application.class,args);}
 @Value("${SUPABASE_URL:}") String url;
 @Value("${LOCAL_MODE:false}") boolean local;
 static org.springframework.security.oauth2.core.OAuth2TokenValidator<Jwt> validators(String iss){return new org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer(iss),
       new JwtClaimValidator<List<String>>("aud",aud->aud!=null&&aud.contains("authenticated")),
       new JwtClaimValidator<Object>("exp",Objects::nonNull),
       new JwtClaimValidator<String>("sub",s->s!=null&&s.matches("(?i)[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}")));}
 @Bean SecurityFilterChain filter(HttpSecurity http,@Value("${DOCS:false}") boolean docs) throws Exception {
   http.csrf(c->c.disable()).sessionManagement(s->s.sessionCreationPolicy(org.springframework.security.config.http.SessionCreationPolicy.STATELESS))
   .headers(h->h.contentSecurityPolicy(c->c.policyDirectives(docs&&local?"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'":"default-src 'none'; frame-ancestors 'none'")))
   .authorizeHttpRequests(a->{
     a.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
     a.requestMatchers("/actuator/health","/api/v1/demo","/api/v1/shared").permitAll();
     if(docs && local)a.requestMatchers("/swagger-ui/**","/swagger-ui.html","/v3/api-docs/**").permitAll();
     if(local)a.requestMatchers("/api/v1/**").permitAll();
     a.anyRequest().authenticated();
   });
   if(!local){
     if(!url.startsWith("https://"))throw new IllegalStateException("Missing SUPABASE_URL");
     String iss=url+"/auth/v1";
     var decoder=NimbusJwtDecoder.withJwkSetUri(iss+"/.well-known/jwks.json").jwsAlgorithm(org.springframework.security.oauth2.jose.jws.SignatureAlgorithm.ES256).build();
     decoder.setJwtValidator(validators(iss));
http.oauth2ResourceServer(o->o.jwt(j->j.decoder(decoder)));
   }
   return http.build();
 }
 @Bean @org.springframework.core.annotation.Order(org.springframework.core.Ordered.HIGHEST_PRECEDENCE) Filter guard(@Value("${APP_ORIGIN:http://localhost:5173}") String origin){
   return new org.springframework.web.filter.OncePerRequestFilter(){
     protected void doFilterInternal(HttpServletRequest r,HttpServletResponse s,FilterChain chain)throws IOException,ServletException {
       s.setHeader("X-Request-Id",UUID.randomUUID().toString());
       String o=r.getHeader("Origin");
       if(o!=null&&!origin.equals(o)&&!(local&&o.equals("http://127.0.0.1:5173"))){s.sendError(403);return;}
       if(o!=null){s.setHeader("Access-Control-Allow-Origin",o);s.setHeader("Access-Control-Allow-Headers","Authorization,Content-Type");s.setHeader("Access-Control-Allow-Methods","GET,POST,PATCH,PUT,DELETE,OPTIONS");}
       if("OPTIONS".equals(r.getMethod())){s.setStatus(204);return;}
       if(local&&!r.getServerName().matches("localhost|127\\.0\\.0\\.1|backend")){s.sendError(403);return;}
       if(r.getContentLengthLong()>262144||r.getHeader("Transfer-Encoding")!=null){s.sendError(413);return;}
       chain.doFilter(r,s);
     }
   };
 }
}



