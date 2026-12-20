package app.spritetool;

import android.content.res.AssetManager;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Tiny static HTTP server bound to 127.0.0.1:8765 serving the app's
 * assets (index.html etc.) for testing from a laptop via
 * {@code adb forward tcp:8765 tcp:8765}. Loopback only: nothing is
 * exposed to the local network.
 */
final class LocalhostServer {
    static final int PORT = 8765;

    private final AssetManager assets;
    private ServerSocket serverSocket;
    private Thread acceptThread;
    private volatile boolean running;

    LocalhostServer(AssetManager assets) {
        this.assets = assets;
    }

    synchronized String start() {
        if (running) {
            return status();
        }
        try {
            serverSocket = new ServerSocket(PORT, 16, InetAddress.getByName("127.0.0.1"));
        } catch (IOException e) {
            return "ERROR: cannot bind 127.0.0.1:" + PORT + " (" + e.getMessage() + ")";
        }
        running = true;
        acceptThread = new Thread(this::acceptLoop, "spritetool-localhost");
        acceptThread.setDaemon(true);
        acceptThread.start();
        return status();
    }

    synchronized String stop() {
        running = false;
        if (serverSocket != null) {
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
            serverSocket = null;
        }
        return status();
    }

    String status() {
        return running
                ? "running http://127.0.0.1:" + PORT + "/"
                : "stopped";
    }

    boolean isRunning() {
        return running;
    }

    private void acceptLoop() {
        while (running) {
            try {
                Socket client = serverSocket.accept();
                Thread t = new Thread(() -> handle(client), "spritetool-http");
                t.setDaemon(true);
                t.start();
            } catch (IOException e) {
                if (running) {
                    // Transient accept error; keep serving.
                    try {
                        Thread.sleep(50);
                    } catch (InterruptedException ignored) {
                        return;
                    }
                }
            }
        }
    }

    private void handle(Socket client) {
        try (Socket socket = client) {
            socket.setSoTimeout(10_000);
            BufferedReader reader = new BufferedReader(
                    new InputStreamReader(socket.getInputStream(), StandardCharsets.ISO_8859_1));
            String requestLine = reader.readLine();
            if (requestLine == null) {
                return;
            }
            // Drain headers.
            String line;
            while ((line = reader.readLine()) != null && !line.isEmpty()) {
                // ignored
            }
            String[] parts = requestLine.split(" ");
            OutputStream out = socket.getOutputStream();
            if (parts.length < 2 || !(parts[0].equals("GET") || parts[0].equals("HEAD"))) {
                writeResponse(out, 405, "Method Not Allowed", "text/plain; charset=utf-8",
                        "405 Method Not Allowed".getBytes(StandardCharsets.UTF_8), false);
                return;
            }
            boolean headOnly = parts[0].equals("HEAD");
            String path = parts[1];
            int q = path.indexOf('?');
            if (q >= 0) {
                path = path.substring(0, q);
            }
            path = URLDecoder.decode(path, StandardCharsets.UTF_8.name());
            if (path.startsWith("/")) {
                path = path.substring(1);
            }
            if (path.isEmpty()) {
                path = "index.html";
            }
            // No directory traversal outside assets/.
            if (path.contains("..") || path.contains("\\")) {
                writeResponse(out, 403, "Forbidden", "text/plain; charset=utf-8",
                        "403 Forbidden".getBytes(StandardCharsets.UTF_8), headOnly);
                return;
            }
            byte[] body;
            try (InputStream in = assets.open(path)) {
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                byte[] chunk = new byte[8192];
                int n;
                while ((n = in.read(chunk)) != -1) {
                    buffer.write(chunk, 0, n);
                }
                body = buffer.toByteArray();
            } catch (IOException e) {
                writeResponse(out, 404, "Not Found", "text/plain; charset=utf-8",
                        ("404 Not Found: " + path).getBytes(StandardCharsets.UTF_8), headOnly);
                return;
            }
            writeResponse(out, 200, "OK", contentType(path), body, headOnly);
        } catch (IOException ignored) {
            // Client went away; nothing to do.
        }
    }

    private static void writeResponse(OutputStream out, int code, String reason,
                                      String contentType, byte[] body, boolean headOnly)
            throws IOException {
        String headers = "HTTP/1.1 " + code + " " + reason + "\r\n"
                + "Content-Type: " + contentType + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Cache-Control: no-store\r\n"
                + "Connection: close\r\n\r\n";
        out.write(headers.getBytes(StandardCharsets.ISO_8859_1));
        if (!headOnly) {
            out.write(body);
        }
        out.flush();
    }

    private static String contentType(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html") || p.endsWith(".htm")) return "text/html; charset=utf-8";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript; charset=utf-8";
        if (p.endsWith(".css")) return "text/css; charset=utf-8";
        if (p.endsWith(".json")) return "application/json; charset=utf-8";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".gif")) return "image/gif";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".xml") || p.endsWith(".plist")) return "application/xml; charset=utf-8";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".ttf")) return "font/ttf";
        return "application/octet-stream";
    }
}
