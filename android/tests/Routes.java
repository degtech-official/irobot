package ru.sknt.irobot;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Pattern;

public final class Routes {
    public static void main(String[] args) throws Exception {
        Path root = Path.of(args[0]);
        var links = Pattern.compile("href=\"(https://[^\"]+)\"");
        try (var assets = Files.walk(root)) {
            for (var file : assets.filter(Files::isRegularFile).toList()) {
                String name = root.relativize(file).toString().replace('\\','/');
                String path = GameFiles.local(GameFiles.HOME + name);
                if (!name.equals(path) || GameFiles.mime(path) == null) throw new AssertionError(name);
                if (!name.endsWith(".js") && !name.endsWith(".html")) continue;
                var m = links.matcher(Files.readString(file));
                while (m.find()) if (!GameFiles.external(m.group(1))) throw new AssertionError(m.group(1));
            }
        }
        if (!"index.html".equals(GameFiles.local(GameFiles.HOME))) throw new AssertionError();
        for (String url : new String[]{GameFiles.HOME + "maps/planet", GameFiles.HOME + "maps/planet/20260715_001004_pt/14/8040/5025.pbf",
                "https://tiles.openfreemap.org/planet", "https://photon.komoot.io/api/?limit=8&lang=default&q=City"}) {
            if (!GameFiles.network(url) || GameFiles.external(url)) throw new AssertionError(url);
        }
        for (String url : new String[]{"file:///android_asset/index.html", "content://local/file", "https://unexpected.invalid",
                "https://irobot.sknt.ru/_dt/m.js?1", "http://irobot.sknt.ru/", "https://irobot.sknt.ru/../index.html",
                "https://photon.komoot.io/api/doc", "https://tiles.openfreemap.org/planet.js"}) {
            if (GameFiles.network(url) || GameFiles.external(url) || GameFiles.local(url) != null) throw new AssertionError(url);
        }
    }
}
