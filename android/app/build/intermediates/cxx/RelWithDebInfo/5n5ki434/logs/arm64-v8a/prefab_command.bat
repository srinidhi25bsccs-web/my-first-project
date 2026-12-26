@echo off
"C:\\Program Files\\Microsoft\\jdk-17.0.21.103-hotspot\\bin\\java" ^
  --enable-native-access ^
  ALL-UNNAMED ^
  --class-path ^
  "C:\\Users\\srinidhi r\\.gradle\\caches\\modules-2\\files-2.1\\com.google.prefab\\cli\\2.1.0\\aa32fec809c44fa531f01dcfb739b5b3304d3050\\cli-2.1.0-all.jar" ^
  com.google.prefab.cli.AppKt ^
  --build-system ^
  cmake ^
  --platform ^
  android ^
  --abi ^
  arm64-v8a ^
  --os-version ^
  24 ^
  --stl ^
  c++_shared ^
  --ndk-version ^
  27 ^
  --output ^
  "C:\\Users\\SRINID~1\\AppData\\Local\\Temp\\agp-prefab-staging17640532556418955124\\staged-cli-output" ^
  "C:\\Users\\srinidhi r\\.gradle\\caches\\9.4.1\\transforms\\99830a43772107665e63e09e536d7690\\transformed\\react-android-0.88.2-release\\prefab" ^
  "C:\\Users\\srinidhi r\\.gradle\\caches\\9.4.1\\transforms\\fb26b0046ddf544503e936a8a60f34c2\\transformed\\kolibri-android-0.3.0\\prefab" ^
  "C:\\Users\\srinidhi r\\.gradle\\caches\\9.4.1\\transforms\\30605e8241fd50bec09def82eb685929\\transformed\\hermes-android-260318099.0.5-release\\prefab" ^
  "C:\\Users\\srinidhi r\\.gradle\\caches\\9.4.1\\transforms\\b824fe7f39af56dedc55d130e4b093ac\\transformed\\fbjni-0.7.0\\prefab"
