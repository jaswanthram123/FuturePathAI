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

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;

@EnabledIfEnvironmentVariable(named="FP_DB_TEST",matches="true")
class OwnershipTest {
 JwtAuthenticationToken user(){
  Jwt jwt=Jwt.withTokenValue("test").header("alg","ES256").subject(UUID.randomUUID().toString()).build();
  return new JwtAuthenticationToken(jwt);
 }
 @Test void twoUsersCannotReadOrModifyEachOthersRecords(){
   var ds=new DriverManagerDataSource(System.getenv("DB_URL"),System.getenv("DB_USER"),System.getenv("DB_PASSWORD"));
   var jdbc=new JdbcTemplate(ds);
   var json=new ObjectMapper();
   var api=new Workspace(jdbc,json);
   var first=user();var second=user();
   new TransactionTemplate(new DataSourceTransactionManager(ds)).executeWithoutResult(tx->{
     tx.setRollbackOnly();
     for(String kind:List.of("decisions","goals","reports","trees","conversations")){
       var data=json.createObjectNode().put("name","fixture").put("admin",true).put("owner",second.getToken().getSubject());
       UUID id=api.create(first,kind,data).get("id");
       assertEquals("fixture",api.item(first,kind,id).get("name").asString());
       assertTrue(api.list(second,kind,0).isEmpty());
       assertThrows(ResponseStatusException.class,()->api.item(second,kind,id));
       assertThrows(ResponseStatusException.class,()->api.delete(second,kind,id));
       assertThrows(ResponseStatusException.class,()->api.update(second,kind,id,data,mock(HttpServletRequest.class)));
     }
     assertThrows(ResponseStatusException.class,()->api.metrics(first));
     var id=api.owner(first);
     api.quota(id,"test",1);
     assertThrows(ResponseStatusException.class,()->api.quota(id,"test",1));
   });
 }
}
