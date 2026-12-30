# Я.Робот для Android

Пакет `ru.sknt.irobot`. Минимум Android 8 и WebView 108. Игра и звук работают из APK, для нового района нужны карты и поиск по HTTPS. Статья из [политики](../site/privacy/index.html) попадает в приложение при сборке.

Сборка под Windows использует PowerShell 7, Node.js 22+, JDK 21, Android SDK Platform 36 и Build Tools 36.0.0. Укажите `JAVA_HOME` и `ANDROID_HOME`. Задайте пути к ключу и защищённому паролю вне репозитория.

```powershell
./android/Build.ps1 -OutputRoot ../builds -KeyStore $key -PasswordFile $dpapi
```

По умолчанию используется псевдоним `irobot`. Вместо файла Windows DPAPI можно передать пароль через окружение `IROBOT_STOREPASS`. Для обновления сохраняйте подпись, увеличивайте [version-code](version-code) и сверяйте версию с [манифестом сайта](../site/site-version.json). Параметр `-BundleTool` с путём к официальному `bundletool-all-1.18.3.jar` добавляет к APK подписанный AAB. Берите только `irobot-*.apk` и `irobot-*.aab`. Перед выпуском выполните `node --test` из корня проекта.
