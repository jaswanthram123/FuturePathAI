import signal, subprocess, time, sys

children = []


def stop(*_):
    for child in children:
        child.terminate()
    for child in children:
        try:
            child.wait(timeout=8)
        except subprocess.TimeoutExpired:
            child.kill()
    raise SystemExit(1 if not _ else 0)


signal.signal(signal.SIGTERM, stop)
signal.signal(signal.SIGINT, stop)
children.append(
    subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--no-access-log",
            "--limit-concurrency",
            "8",
        ]
    )
)
children.append(
    subprocess.Popen(
        [
            "java",
            "-Xmx160m",
            "-Xss512k",
            "-XX:ActiveProcessorCount=1",
            "-XX:+UseSerialGC",
            "-jar",
            "api.jar",
        ]
    )
)
while all(c.poll() is None for c in children):
    time.sleep(1)
stop()
