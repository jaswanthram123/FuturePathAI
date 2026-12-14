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
class WorkspaceTest {
 JdbcTemplate db=mock(JdbcTemplate.class);
 Workspace api=new Workspace(db,new ObjectMapper());
 @Test void anonymousRejected(){assertEquals(401,assertThrows(ResponseStatusException.class,()->api.owner(null)).getStatusCode().value());}
 @Test void deniesMissingRecord(){api.local=true;UUID id=UUID.randomUUID();assertEquals(404,assertThrows(ResponseStatusException.class,()->api.item(null,"decisions",id)).getStatusCode().value());verify(db).queryForList("select data::text from fp.items where owner=? and kind=? and id=?",String.class,Workspace.sandbox,"decisions",id);}
 @Test void deniesAdmin(){api.local=true;assertThrows(ResponseStatusException.class,()->api.metrics(null));}
 @Test void quota(){assertEquals(429,assertThrows(ResponseStatusException.class,()->api.quota(Workspace.sandbox,"sim",10)).getStatusCode().value());}
}
