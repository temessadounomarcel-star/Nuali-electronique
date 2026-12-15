# syntax=docker/dockerfile:1.7
# ---------- Construction ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -B -q dependency:go-offline
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -q package -DskipTests \
    && cp target/nuali-backend-*.jar /build/app.jar

# ---------- Exécution ----------
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S nuali && adduser -S nuali -G nuali
WORKDIR /app
COPY --from=build /build/app.jar app.jar
RUN mkdir -p /app/uploads && chown nuali:nuali /app/uploads
USER nuali
ENV SPRING_PROFILES_ACTIVE=prod \
    UPLOADS_DIR=/app/uploads \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080
VOLUME ["/app/uploads"]
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 \
    CMD wget -qO- http://127.0.0.1:8080/actuator/health/readiness | grep -q '"UP"' || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
