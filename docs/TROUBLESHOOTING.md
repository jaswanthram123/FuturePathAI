# Troubleshooting
If Windows reports an occupied port, check whether an earlier instance is already serving the application. Use stop.ps1 only for processes started by this checkout. Inspect .local/*.log for failures. A detached process may be terminated by an IDE when its session ends. Restart with start.ps1.

Confirm Java 21 is selected with javac -version. Use npm.cmd in Windows PowerShell. Use a short checkout path if Windows path limits interfere. Maven fetches may take several minutes. A Mockito self-attachment warning on Java 21 does not indicate a failed test. Flyway warns that PostgreSQL 19 is newer than its verified range. Compose uses version 18.

An HTTP 422 indicates invalid decision data, duplicate names, unsupported iterations or weights. A 429 indicates queue capacity or quota exhaustion. Check /actuator/health, the private engine log and ENGINE_KEY when simulations fail. A 403 on admin metrics is expected for standard users. Supabase redirect failures often indicate a site URL mismatch or a PKCE link opened in another browser.
