package com.futurepath;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import static org.junit.jupiter.api.Assertions.*;
class TokenTest {
 private Jwt token(String aud, String iss, long remaining) {
  return Jwt.withTokenValue("fixture").header("alg","ES256").issuer(iss)
    .subject(UUID.randomUUID().toString()).audience(List.of(aud))
    .issuedAt(Instant.now().minusSeconds(600)).expiresAt(Instant.now().plusSeconds(remaining)).build();
 }
 @Test void rejectsExpired(){assertTrue(Application.validators("issuer").validate(token("authenticated","issuer",-300)).hasErrors());}
 @Test void rejectsWrongAudience(){assertTrue(Application.validators("issuer").validate(token("other","issuer",300)).hasErrors());}
 @Test void rejectsOtherIssuer(){assertTrue(Application.validators("issuer").validate(token("authenticated","wrong",300)).hasErrors());}
 @Test void acceptsClaims(){assertFalse(Application.validators("issuer").validate(token("authenticated","issuer",300)).hasErrors());}
}
