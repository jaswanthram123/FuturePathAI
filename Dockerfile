FROM maven:3.9-eclipse-temurin-21 AS java
WORKDIR /build
COPY backend-java/ .
RUN mvn -ntp -B package
FROM eclipse-temurin:21-jre AS runtime
FROM python:3.12-slim
COPY --from=runtime /opt/java/openjdk /opt/java/openjdk
ENV PATH="/opt/java/openjdk/bin:${PATH}" OPENBLAS_NUM_THREADS=1 BIND=0.0.0.0 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY ai-engine/requirements.lock .
RUN pip install --no-cache-dir -r requirements.lock && useradd -m -u 10001 fp
COPY ai-engine/app app
COPY deployment/supervise.py .
COPY --from=java /build/target/futurepath-1.0.0.jar api.jar
USER fp
EXPOSE 8080
HEALTHCHECK --interval=30s --start-period=70s CMD python -c "import os,urllib.request;urllib.request.urlopen('http://127.0.0.1:'+os.getenv('PORT','8080')+'/actuator/health',timeout=4)"
CMD ["python","supervise.py"]
