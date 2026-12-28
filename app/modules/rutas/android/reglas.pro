# Valhalla se llama desde C++ y usa reflexion: que nadie le cambie los nombres al compactar la version final
-keep class com.valhalla.** { *; }
-keep class com.osrm.** { *; }
-keepattributes *Annotation*, Signature, InnerClasses, EnclosingMethod
-dontwarn com.valhalla.**
