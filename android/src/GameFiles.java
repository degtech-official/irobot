package ru.sknt.irobot;

import java.util.regex.Pattern;

final class GameFiles {
    static final String HOME = "https://irobot.sknt.ru/";
    private static final String LANGUAGE = HOME + "?lang=";
    static final String POLICY = "default-src 'none'; script-src 'self'; worker-src 'self'; "
        + "connect-src 'self' https://tiles.openfreemap.org https://photon.komoot.io; "
        + "img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; "
        + "media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
    private static final Pattern FILE = Pattern.compile("(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\\.[a-z0-9]+");
    private static final Pattern MAP = Pattern.compile(
        "https://(?:irobot\\.sknt\\.ru/maps|tiles\\.openfreemap\\.org)/planet"
        + "(?:/[\\w-]+/\\d{1,2}/\\d{1,5}/\\d{1,5}\\.pbf)?");

    static boolean network(String url) {
        return MAP.matcher(url).matches() || url.startsWith("https://photon.komoot.io/api/?");
    }

    static boolean language(String code) {
        return code != null && switch (code) {
            case "ru", "en", "zh", "de", "ja", "fr", "it", "hi", "ar", "es" -> true;
            default -> false;
        };
    }

    static String start(String code) {
        return language(code) ? LANGUAGE + code : HOME;
    }

    static boolean entry(String url) {
        return HOME.equals(url) || url != null && url.startsWith(LANGUAGE) && language(url.substring(LANGUAGE.length()));
    }

    static String local(String url) {
        if (entry(url)) return "index.html";
        if (!url.startsWith(HOME)) return null;
        String path = url.substring(HOME.length());
        return FILE.matcher(path).matches() ? path : null;
    }

    static String mime(String path) {
        return switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "js" -> "application/javascript";
            case "html" -> "text/html";
            case "css" -> "text/css";
            case "svg" -> "image/svg+xml";
            case "webp" -> "image/webp";
            case "mp3" -> "audio/mpeg";
            case "wav" -> "audio/wav";
            case "ttf" -> "font/ttf";
            case "woff2" -> "font/woff2";
            case "bin" -> "application/octet-stream";
            case "txt" -> "text/plain";
            default -> null;
        };
    }

    static boolean external(String url) {
        return switch (url) {
            case "https://irobot.sknt.ru/privacy", "https://degtech.sknt.ru/", "https://github.com/Degtiv",
                 "https://github.com/degtech-official/irobot/issues",
                 "https://github.com/degtech-official/irobot/tree/main/site/atlas",
                 "https://www.openstreetmap.org/copyright", "https://openmaptiles.org/",
                 "https://openfreemap.org/", "https://opendatacommons.org/licenses/odbl/1-0/",
                 "https://cds.climate.copernicus.eu/", "https://registry.opendata.aws/wbg-cckp/",
                 "https://creativecommons.org/licenses/by/4.0/" -> true;
            default -> false;
        };
    }
}
