package ru.sknt.irobot;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.regex.Pattern;
import java.util.zip.ZipFile;

public final class Routes {
    public static void main(String[] args) throws Exception {
        Path root = Path.of(args[0]);
        String assetsDir = args[1].endsWith(".aab") ? "base/assets/" : "assets/";
        var links = Pattern.compile("href=\"(https://[^\"]+)\"");
        try (var apk = new ZipFile(args[1]); var assets = Files.walk(root)) {
            var files = assets.filter(Files::isRegularFile).toList();
            if (apk.stream().anyMatch(e -> e.getName().contains("\\"))) throw new AssertionError("Invalid package separator");
            if (apk.stream().filter(e -> e.getName().startsWith(assetsDir) && !e.isDirectory()).count() != files.size())
                throw new AssertionError("Unexpected package assets");
            for (var file : files) {
                String name = root.relativize(file).toString().replace('\\','/');
                var entry = apk.getEntry(assetsDir + name);
                if (entry == null) throw new AssertionError("Missing package asset " + name);
                try (var input = apk.getInputStream(entry)) {
                    if (!Arrays.equals(input.readAllBytes(), Files.readAllBytes(file))) throw new AssertionError(name);
                }
                String path = GameFiles.local(GameFiles.HOME + name);
                if (!name.equals(path) || GameFiles.mime(path) == null) throw new AssertionError(name);
                if (!name.endsWith(".js") && !name.endsWith(".html")) continue;
                var m = links.matcher(Files.readString(file));
                while (m.find()) if (!GameFiles.external(m.group(1))) throw new AssertionError(m.group(1));
            }
        }
        if (!"index.html".equals(GameFiles.local(GameFiles.HOME))) throw new AssertionError();
        for (String code : "ru en zh de ja fr it hi ar es".split(" ")) {
            String url = GameFiles.start(code);
            if (!url.equals(GameFiles.HOME + "?lang=" + code) || !"index.html".equals(GameFiles.local(url))
                || GameFiles.network(url) || GameFiles.external(url)) throw new AssertionError(url);
        }
        if (!GameFiles.HOME.equals(GameFiles.start(null))) throw new AssertionError();
        for (String invalid : new String[]{"", "AR", "unknown", "ar&x=en", "ja/", "ru#other", "../en", "%65n"}) {
            if (!GameFiles.HOME.equals(GameFiles.start(invalid)) || GameFiles.local(GameFiles.HOME + "?lang=" + invalid) != null)
                throw new AssertionError(invalid);
        }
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
