# GuardianLink — Phase 3: Android Rider App
# ===========================================
# READ CLAUDE.md FIRST for full project context.
# This session builds the android/ folder ONLY.
# Backend (Phase 1) must be running. Dashboard (Phase 2) is independent.
# Do not touch backend/ or dashboard/ in this session.

---

## Your Goal This Session

Build a fully working Android app (Kotlin + Jetpack Compose) that:
1. Compiles with `./gradlew assembleDebug` — zero errors
2. Authenticates riders via Firebase phone OTP
3. Stores emergency contacts in Room DB (works offline)
4. Triggers SOS: ALWAYS sends SMS first via `SmsManager`, then HTTP to backend
5. Shares live GPS location every 2 minutes via foreground service
6. Shows shift state machine: IDLE → ON_SHIFT → SOS_ACTIVE → RESOLVED
7. Passes all JUnit unit tests

**Completion check**: debug APK installs on an Android 9+ emulator,
rider can log in, add a contact, tap SOS, and SMS is dispatched.

---

## Folder Structure to Create

```
guardianlink/
└── android/
    ├── build.gradle.kts           ← project-level
    ├── settings.gradle.kts
    ├── gradle.properties
    ├── gradle/
    │   └── wrapper/
    │       ├── gradle-wrapper.jar
    │       └── gradle-wrapper.properties
    ├── gradlew
    ├── gradlew.bat
    ├── local.properties.example
    └── app/
        ├── build.gradle.kts       ← app-level
        ├── google-services.json.example
        ├── proguard-rules.pro
        └── src/
            ├── main/
            │   ├── AndroidManifest.xml
            │   ├── res/
            │   │   ├── values/
            │   │   │   ├── strings.xml
            │   │   │   ├── colors.xml
            │   │   │   └── themes.xml
            │   │   └── values-hi/
            │   │       └── strings.xml    ← Hindi translations
            │   └── java/app/guardianlink/
            │       ├── GuardianLinkApp.kt
            │       ├── MainActivity.kt
            │       ├── di/
            │       │   ├── NetworkModule.kt
            │       │   ├── DatabaseModule.kt
            │       │   └── AppModule.kt
            │       ├── data/
            │       │   ├── local/
            │       │   │   ├── db/
            │       │   │   │   ├── AppDatabase.kt
            │       │   │   │   ├── dao/
            │       │   │   │   │   ├── ContactDao.kt
            │       │   │   │   │   └── SosEventDao.kt
            │       │   │   │   └── entities/
            │       │   │   │       ├── ContactEntity.kt
            │       │   │   │       └── SosEventEntity.kt
            │       │   │   └── prefs/
            │       │   │       └── UserPreferences.kt
            │       │   ├── remote/
            │       │   │   ├── api/
            │       │   │   │   ├── ApiService.kt
            │       │   │   │   └── ApiClient.kt
            │       │   │   └── dto/
            │       │   │       ├── SosRequest.kt
            │       │   │       ├── SosResponse.kt
            │       │   │       ├── LocationRequest.kt
            │       │   │       └── AuthDto.kt
            │       │   └── repository/
            │       │       ├── AuthRepository.kt
            │       │       ├── SosRepository.kt
            │       │       ├── LocationRepository.kt
            │       │       └── ContactRepository.kt
            │       ├── domain/
            │       │   ├── model/
            │       │   │   ├── Rider.kt
            │       │   │   ├── Contact.kt
            │       │   │   └── SosEvent.kt
            │       │   └── usecase/
            │       │       ├── TriggerSosUseCase.kt
            │       │       ├── SendSmsUseCase.kt
            │       │       ├── GetLocationUseCase.kt
            │       │       └── ManageContactsUseCase.kt
            │       ├── presentation/
            │       │   ├── theme/
            │       │   │   ├── Theme.kt
            │       │   │   ├── Color.kt
            │       │   │   └── Type.kt
            │       │   ├── navigation/
            │       │   │   └── NavGraph.kt
            │       │   ├── screens/
            │       │   │   ├── splash/
            │       │   │   │   └── SplashScreen.kt
            │       │   │   ├── onboarding/
            │       │   │   │   ├── OnboardingScreen.kt
            │       │   │   │   └── OnboardingViewModel.kt
            │       │   │   ├── auth/
            │       │   │   │   ├── PhoneInputScreen.kt
            │       │   │   │   ├── OtpVerifyScreen.kt
            │       │   │   │   └── AuthViewModel.kt
            │       │   │   ├── contacts/
            │       │   │   │   ├── ContactsScreen.kt
            │       │   │   │   └── ContactsViewModel.kt
            │       │   │   ├── home/
            │       │   │   │   ├── HomeScreen.kt
            │       │   │   │   └── HomeViewModel.kt
            │       │   │   ├── history/
            │       │   │   │   ├── HistoryScreen.kt
            │       │   │   │   └── HistoryViewModel.kt
            │       │   │   └── settings/
            │       │   │       ├── SettingsScreen.kt
            │       │   │       └── SettingsViewModel.kt
            │       │   └── components/
            │       │       ├── SosButton.kt
            │       │       ├── StatusBadge.kt
            │       │       └── ContactCard.kt
            │       └── service/
            │           ├── LocationForegroundService.kt
            │           ├── SosVolumeButtonReceiver.kt
            │           └── CheckInWorker.kt
            └── test/
                └── java/app/guardianlink/
                    ├── TriggerSosUseCaseTest.kt
                    ├── SendSmsUseCaseTest.kt
                    └── ContactRepositoryTest.kt
```

---

## Gradle Configuration

### `settings.gradle.kts`
```kotlin
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "GuardianLink"
include(":app")
```

### `build.gradle.kts` (project-level)
```kotlin
plugins {
    id("com.android.application") version "8.4.0" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
    id("com.google.dagger.hilt.android") version "2.51.1" apply false
    id("com.google.gms.google-services") version "4.4.2" apply false
    id("org.jetbrains.kotlin.plugin.serialization") version "1.9.24" apply false
}
```

### `app/build.gradle.kts` (app-level)

```kotlin
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.dagger.hilt.android")
    id("com.google.gms.google-services")
    id("org.jetbrains.kotlin.plugin.serialization")
    kotlin("kapt")
}

android {
    namespace = "app.guardianlink"
    compileSdk = 34

    defaultConfig {
        applicationId = "app.guardianlink"
        minSdk = 28
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"

        // Read from local.properties
        val backendUrl = project.findProperty("BACKEND_BASE_URL") as String?
            ?: "http://10.0.2.2:8000"
        buildConfigField("String", "BACKEND_BASE_URL", "\"$backendUrl\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.14"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // Compose BOM
    val composeBom = platform("androidx.compose:compose-bom:2024.05.00")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")

    // Core Android
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.1")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.1")
    implementation("androidx.activity:activity-compose:1.9.0")
    implementation("androidx.navigation:navigation-compose:2.7.7")

    // Hilt DI
    implementation("com.google.dagger:hilt-android:2.51.1")
    kapt("com.google.dagger:hilt-android-compiler:2.51.1")
    implementation("androidx.hilt:hilt-navigation-compose:1.2.0")

    // Room DB
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    kapt("androidx.room:room-compiler:2.6.1")

    // DataStore
    implementation("androidx.datastore:datastore-preferences:1.1.1")

    // Network
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.retrofit2:converter-kotlinx-serialization:2.11.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.6.3")

    // Location
    implementation("com.google.android.gms:play-services-location:21.3.0")

    // Firebase Auth
    implementation(platform("com.google.firebase:firebase-bom:33.1.0"))
    implementation("com.google.firebase:firebase-auth-ktx")

    // WorkManager
    implementation("androidx.work:work-runtime-ktx:2.9.0")
    implementation("androidx.hilt:hilt-work:1.2.0")
    kapt("androidx.hilt:hilt-compiler:1.2.0")

    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.8.1")

    // Testing
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.mockito.kotlin:mockito-kotlin:5.3.1")
    testImplementation("androidx.room:room-testing:2.6.1")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.8.1")
    androidTestImplementation("androidx.test.ext:junit:1.1.5")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.1")
}
```

---

## AndroidManifest.xml

Include ALL of these permissions. None can be omitted:

```xml
<uses-permission android:name="android.permission.SEND_SMS" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
<uses-permission android:name="android.permission.VIBRATE" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<application
    android:name=".GuardianLinkApp"
    android:theme="@style/Theme.GuardianLink"
    ...>

    <activity android:name=".MainActivity"
        android:windowSoftInputMode="adjustResize"
        android:exported="true">
        <intent-filter>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent-filter>
    </activity>

    <!-- Foreground GPS service -->
    <service
        android:name=".service.LocationForegroundService"
        android:foregroundServiceType="location"
        android:exported="false" />

    <!-- WorkManager worker for check-in timer -->
    <provider
        android:name="androidx.work.impl.WorkManagerInitializer"
        android:authorities="${applicationId}.workmanager-init"
        tools:node="remove" />

</application>
```

---

## Theme

### `presentation/theme/Color.kt`
```kotlin
val Red700    = Color(0xFFD32F2F)   // SOS button, critical
val Red400    = Color(0xFFEF5350)   // light red
val Red900    = Color(0xFFB71C1C)   // pressed SOS
val Green500  = Color(0xFF4CAF50)   // safe, online
val Amber700  = Color(0xFFFF9800)   // warning
val Grey900   = Color(0xFF121212)   // dark background
val Grey800   = Color(0xFF1E1E1E)   // surface
val White     = Color(0xFFFFFFFF)
val GreyText  = Color(0xFFABABAB)
```

### `presentation/theme/Theme.kt`
```kotlin
// Dark theme only (isSystemInDarkTheme always true, no light mode toggle)
// colorScheme:
//   primary = Red700
//   background = Grey900
//   surface = Grey800
//   onBackground = White
//   onSurface = White
//   secondary = Green500
// Set status bar to dark (transparent)
```

---

## Data Layer

### `data/local/entities/ContactEntity.kt`
```kotlin
@Entity(tableName = "contacts")
data class ContactEntity(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    val name: String,
    val phone: String,
    val relationship: String?,
    val createdAt: Long = System.currentTimeMillis()
)
```

### `data/local/entities/SosEventEntity.kt`
```kotlin
@Entity(tableName = "sos_events")
data class SosEventEntity(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    val latitude: Double,
    val longitude: Double,
    val incidentType: String,
    val status: String = "active",
    val smsSent: Boolean = false,
    val smsSentTo: String?,  // comma-separated phone numbers
    val synced: Boolean = false,  // has this been sent to backend?
    val createdAt: Long = System.currentTimeMillis()
)
```

### `data/local/dao/ContactDao.kt`
```kotlin
@Dao
interface ContactDao {
    @Query("SELECT * FROM contacts ORDER BY createdAt ASC")
    fun getAllContacts(): Flow<List<ContactEntity>>

    @Query("SELECT * FROM contacts")
    suspend fun getAllContactsOnce(): List<ContactEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(contact: ContactEntity)

    @Delete
    suspend fun delete(contact: ContactEntity)

    @Update
    suspend fun update(contact: ContactEntity)

    @Query("SELECT COUNT(*) FROM contacts")
    suspend fun getCount(): Int
}
```

### `data/local/dao/SosEventDao.kt`
```kotlin
@Dao
interface SosEventDao {
    @Query("SELECT * FROM sos_events ORDER BY createdAt DESC")
    fun getAllEvents(): Flow<List<SosEventEntity>>

    @Insert
    suspend fun insert(event: SosEventEntity)

    @Query("UPDATE sos_events SET synced = 1 WHERE id = :id")
    suspend fun markSynced(id: String)

    @Query("SELECT * FROM sos_events WHERE synced = 0")
    suspend fun getUnsynced(): List<SosEventEntity>
}
```

### `data/local/db/AppDatabase.kt`
```kotlin
@Database(
    entities = [ContactEntity::class, SosEventEntity::class],
    version = 1,
    exportSchema = false
)
@TypeConverters(...)
abstract class AppDatabase : RoomDatabase() {
    abstract fun contactDao(): ContactDao
    abstract fun sosEventDao(): SosEventDao

    companion object {
        const val DATABASE_NAME = "guardianlink.db"
    }
}
```

### `data/local/prefs/UserPreferences.kt`
```kotlin
// DataStore<Preferences> wrapper
// Keys: PHONE_NUMBER, RIDER_NAME, AUTH_TOKEN, SHIFT_ACTIVE, ONBOARDING_COMPLETE
// Expose as Flow<String?> for reactive reads
// Provide suspend fun set*() for writes
class UserPreferences @Inject constructor(
    @ApplicationContext context: Context
) {
    private val dataStore = context.dataStore

    val token: Flow<String?> = dataStore.data.map { it[TOKEN_KEY] }
    val phone: Flow<String?> = dataStore.data.map { it[PHONE_KEY] }
    val name: Flow<String?> = dataStore.data.map { it[NAME_KEY] }

    suspend fun setToken(token: String) { ... }
    suspend fun setPhone(phone: String) { ... }
    suspend fun setName(name: String) { ... }
    suspend fun clear() { dataStore.edit { it.clear() } }
}
```

### `data/remote/api/ApiService.kt`
```kotlin
interface ApiService {

    @POST("api/v1/auth/send-otp")
    suspend fun sendOtp(@Body body: OtpRequest): Response<OtpResponse>

    @POST("api/v1/auth/verify-otp")
    suspend fun verifyOtp(@Body body: OtpVerifyRequest): Response<TokenResponse>

    @GET("api/v1/auth/me")
    suspend fun getMe(): Response<UserDto>

    @GET("api/v1/users/contacts")
    suspend fun getContacts(): Response<List<ContactDto>>

    @POST("api/v1/users/contacts")
    suspend fun addContact(@Body body: ContactCreateDto): Response<ContactDto>

    @PUT("api/v1/users/contacts/{id}")
    suspend fun updateContact(@Path("id") id: String, @Body body: ContactCreateDto): Response<ContactDto>

    @DELETE("api/v1/users/contacts/{id}")
    suspend fun deleteContact(@Path("id") id: String): Response<Unit>

    @POST("api/v1/sos")
    suspend fun createSos(@Body body: SosRequest): Response<SosResponse>

    @PUT("api/v1/sos/{id}/resolve")
    suspend fun resolveSos(@Path("id") id: String): Response<SosResponse>

    @GET("api/v1/sos/history")
    suspend fun getSosHistory(): Response<List<SosResponse>>

    @POST("api/v1/location/update")
    suspend fun updateLocation(@Body body: LocationRequest): Response<Unit>
}
```

### `data/remote/api/ApiClient.kt`
```kotlin
// OkHttpClient with:
//   - AuthInterceptor: reads token from UserPreferences, adds Authorization header
//   - HttpLoggingInterceptor: BODY level in DEBUG, NONE in release
//   - connectTimeout: 15 seconds
//   - readTimeout: 15 seconds
//
// Retrofit with:
//   - baseUrl from BuildConfig.BACKEND_BASE_URL
//   - KotlinSerializationConverterFactory
//   - OkHttpClient above
```

---

## Domain Layer

### `domain/model/Contact.kt`
```kotlin
data class Contact(
    val id: String,
    val name: String,
    val phone: String,
    val relationship: String?
)
```

### `domain/model/SosEvent.kt`
```kotlin
data class SosEvent(
    val id: String,
    val latitude: Double,
    val longitude: Double,
    val incidentType: String,
    val status: String,
    val smsSent: Boolean,
    val smsSentTo: List<String>,
    val createdAt: Long
)
```

---

## Use Cases — Core Business Logic

### `domain/usecase/SendSmsUseCase.kt`

This is the most critical file. Implement it completely, not as a stub.

```kotlin
class SendSmsUseCase @Inject constructor(
    @ApplicationContext private val context: Context,
    private val contactRepository: ContactRepository
) {
    data class SmsResult(
        val totalSent: Int,
        val totalFailed: Int,
        val results: List<ContactResult>
    )

    data class ContactResult(
        val phone: String,
        val success: Boolean,
        val error: String? = null
    )

    suspend fun execute(
        latitude: Double,
        longitude: Double,
        riderName: String,
        incidentType: String = "EMERGENCY"
    ): SmsResult {
        // 1. Read contacts from Room DB — NO network call here
        val contacts = contactRepository.getAllContactsOnce()
        if (contacts.isEmpty()) {
            return SmsResult(0, 0, emptyList())
        }

        // 2. Build the SMS message
        val mapsLink = "https://maps.google.com/?q=$latitude,$longitude"
        val time = SimpleDateFormat("dd MMM yyyy, hh:mm a", Locale.getDefault())
            .format(Date())
        val message = buildMessage(riderName, mapsLink, time, incidentType)

        // 3. Get SmsManager (API-level aware)
        val smsManager: SmsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            context.getSystemService(SmsManager::class.java)
        } else {
            @Suppress("DEPRECATION")
            SmsManager.getDefault()
        }

        // 4. Send to every contact
        val results = contacts.map { contact ->
            try {
                val parts = smsManager.divideMessage(message)
                if (parts.size == 1) {
                    smsManager.sendTextMessage(contact.phone, null, message, null, null)
                } else {
                    smsManager.sendMultipartTextMessage(contact.phone, null, parts, null, null)
                }
                ContactResult(phone = contact.phone, success = true)
            } catch (e: Exception) {
                ContactResult(phone = contact.phone, success = false, error = e.message)
            }
        }

        return SmsResult(
            totalSent = results.count { it.success },
            totalFailed = results.count { !it.success },
            results = results
        )
    }

    private fun buildMessage(name: String, link: String, time: String, type: String): String {
        // Keep under 320 characters (fits in 2 SMS parts)
        return "GUARDIANLINK $type ALERT\n" +
               "Rider: $name\n" +
               "Time: $time\n" +
               "Location: $link\n" +
               "Call them or share with police."
    }
}
```

### `domain/usecase/TriggerSosUseCase.kt`

Execute these steps IN ORDER. Never reorder them.

```kotlin
class TriggerSosUseCase @Inject constructor(
    private val sendSmsUseCase: SendSmsUseCase,
    private val getLocationUseCase: GetLocationUseCase,
    private val sosRepository: SosRepository,
    private val userPreferences: UserPreferences,
    @ApplicationContext private val context: Context
) {
    sealed class Result {
        data class Success(
            val smsSentCount: Int,
            val backendSynced: Boolean,
            val latitude: Double,
            val longitude: Double
        ) : Result()
        data class Error(val message: String) : Result()
    }

    suspend fun execute(incidentType: String = "SOS"): Result {
        return try {
            val riderName = userPreferences.name.first() ?: "Unknown Rider"

            // STEP 1: Get location (timeout 5 sec, fallback to last known)
            val location = getLocationUseCase.getCurrentLocation()

            // STEP 2: Send SMS immediately — this is the primary SLA
            // This fires regardless of internet availability
            val smsResult = sendSmsUseCase.execute(
                latitude  = location.latitude,
                longitude = location.longitude,
                riderName = riderName,
                incidentType = incidentType
            )

            // STEP 3: Vibrate device (confirmation feedback to rider)
            vibrateDevice()

            // STEP 4: Log event to Room DB (works offline)
            val entity = SosEventEntity(
                latitude     = location.latitude,
                longitude    = location.longitude,
                incidentType = incidentType,
                smsSent      = smsResult.totalSent > 0,
                smsSentTo    = smsResult.results.filter { it.success }.joinToString(",") { it.phone }
            )
            sosRepository.saveLocal(entity)

            // STEP 5: Try to sync with backend (non-blocking, best effort)
            val backendSynced = try {
                sosRepository.syncToBackend(
                    latitude     = location.latitude,
                    longitude    = location.longitude,
                    incidentType = incidentType
                )
                true
            } catch (e: Exception) {
                // Backend failed — that's okay, SMS already sent
                // WorkManager will retry later
                sosRepository.scheduleSyncRetry(entity.id)
                false
            }

            Result.Success(
                smsSentCount  = smsResult.totalSent,
                backendSynced = backendSynced,
                latitude      = location.latitude,
                longitude     = location.longitude
            )
        } catch (e: Exception) {
            Result.Error(e.message ?: "Unknown error during SOS")
        }
    }

    private fun vibrateDevice() {
        val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            context.getSystemService(VibratorManager::class.java)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
        vibrator?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 500, 200, 500, 200, 500), -1))
    }
}
```

### `domain/usecase/GetLocationUseCase.kt`
```kotlin
class GetLocationUseCase @Inject constructor(
    @ApplicationContext private val context: Context
) {
    data class LocationResult(val latitude: Double, val longitude: Double)

    suspend fun getCurrentLocation(): LocationResult {
        val client = LocationServices.getFusedLocationProviderClient(context)

        return try {
            // Try high-accuracy current location with 5-second timeout
            withTimeout(5_000L) {
                suspendCancellableCoroutine { cont ->
                    val request = CurrentLocationRequest.Builder()
                        .setPriority(Priority.PRIORITY_HIGH_ACCURACY)
                        .setDurationMillis(5_000L)
                        .build()

                    val task = client.getCurrentLocation(request, null)
                    task.addOnSuccessListener { loc ->
                        if (loc != null) {
                            cont.resume(LocationResult(loc.latitude, loc.longitude))
                        } else {
                            cont.resumeWithException(Exception("Location null"))
                        }
                    }
                    task.addOnFailureListener { e ->
                        cont.resumeWithException(e)
                    }
                }
            }
        } catch (e: Exception) {
            // Fallback: use last known location
            getLastKnownLocation(client)
                ?: throw Exception("Location unavailable. SMS will be sent without coordinates.")
        }
    }

    @Suppress("MissingPermission")
    private suspend fun getLastKnownLocation(client: FusedLocationProviderClient): LocationResult? {
        return suspendCancellableCoroutine { cont ->
            client.lastLocation
                .addOnSuccessListener { loc ->
                    cont.resume(if (loc != null) LocationResult(loc.latitude, loc.longitude) else null)
                }
                .addOnFailureListener {
                    cont.resume(null)
                }
        }
    }
}
```

---

## Services

### `service/LocationForegroundService.kt`

```kotlin
// Foreground service that:
// 1. Shows persistent notification: "GuardianLink is active. Your family can see your location."
//    Notification channel ID: "guardianlink_location"
//    Notification icon: use app icon or a location pin drawable
// 2. Requests location updates every 2 minutes via FusedLocationProviderClient
//    Priority: PRIORITY_BALANCED_POWER_ACCURACY (saves battery)
//    Interval: 120_000ms (2 minutes)
// 3. On each update: calls LocationRepository.updateLocation() → POST /location/update to backend
//    If no internet: stores update locally, syncs when internet returns
// 4. Auto-stops after 12 hours (prevents runaway battery drain)
// 5. Stops when startService called with action "STOP_LOCATION_SERVICE"

// OEM Battery optimization:
// In onStartCommand, check Build.MANUFACTURER for "xiaomi", "realme", "oneplus", "samsung"
// If matched: post a notification with ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS deep-link
// Show this notification only ONCE (use SharedPreferences flag)
```

### `service/CheckInWorker.kt`

```kotlin
// WorkManager Worker that:
// 1. Runs 10 minutes after SOS is triggered (OneTimeWorkRequest with 10-min initial delay)
// 2. Checks if SOS status is still "active" in Room DB
// 3. If still active: send follow-up SMS to all contacts:
//    "GUARDIANLINK FOLLOW-UP: Rider [Name] has not confirmed safety. Please check on them."
// 4. If resolved: do nothing, exit successfully

// Scheduled by TriggerSosUseCase after SOS fires
// Cancelled when rider taps "I'm Safe" (HomeViewModel.confirmSafe())
```

---

## Presentation Layer

### Shift State Machine (`home/HomeViewModel.kt`)

```kotlin
enum class ShiftState { IDLE, ON_SHIFT, SOS_ACTIVE, RESOLVED }

class HomeViewModel @HiltViewModel constructor(
    private val triggerSosUseCase: TriggerSosUseCase,
    private val userPreferences: UserPreferences,
    private val sosRepository: SosRepository,
    private val contactRepository: ContactRepository
) : ViewModel() {

    val shiftState: StateFlow<ShiftState>       // current state
    val shiftDuration: StateFlow<Duration?>     // null if IDLE
    val batteryLevel: StateFlow<Int?>
    val contactCount: StateFlow<Int>
    val sosResult: StateFlow<TriggerSosUseCase.Result?>
    val riderName: StateFlow<String?>
    val countdownSeconds: StateFlow<Int>        // 3→2→1→0, then SOS fires

    // 3-second countdown before SOS fires
    fun initiateSos() {
        // Start countdown: 3, 2, 1
        // At 0: call triggerSos()
        // If cancelSos() called before 0: cancel
    }

    fun cancelSos() { /* cancel countdown */ }

    fun triggerSos() {
        viewModelScope.launch {
            val result = triggerSosUseCase.execute("SOS")
            _shiftState.value = ShiftState.SOS_ACTIVE
            _sosResult.value = result
            // Schedule CheckInWorker (10-min timer)
        }
    }

    fun confirmSafe() {
        // Cancel CheckInWorker
        // Update SOS status to resolved in Room DB
        // Try to sync resolve to backend
        _shiftState.value = ShiftState.RESOLVED
    }

    fun startShift() {
        _shiftState.value = ShiftState.ON_SHIFT
        // Start LocationForegroundService
    }

    fun endShift() {
        _shiftState.value = ShiftState.IDLE
        // Stop LocationForegroundService
    }
}
```

### `presentation/components/SosButton.kt`

```kotlin
@Composable
fun SosButton(
    onSosTrigger: () -> Unit,
    onSosCancel: () -> Unit,
    countdownSeconds: Int,           // -1 = not counting, 3/2/1 = counting
    isActive: Boolean,               // true when SOS is in SOS_ACTIVE state
    enabled: Boolean,
    modifier: Modifier = Modifier
) {
    // Size: 120.dp diameter circular button
    // Color: Red700 (#D32F2F) normally, darker Red900 when pressed, grey when disabled
    // Label: "SOS" (32sp, bold, white) normally
    //        "3", "2", "1" during countdown (large number, white)
    //        "✓ SENT" when isActive = true (green background instead)
    //
    // While counting down:
    //   - Pulsing animation (scale 1.0 → 1.05 → 1.0, repeat)
    //   - Screen flashes red (overlay composable with alpha animation)
    //   - Haptic feedback: HapticFeedbackType.LongPress each second
    //
    // Tap to start countdown (if not counting)
    // Tap again during countdown to cancel
    //
    // Accessibility:
    //   contentDescription = "Emergency SOS button. Tap to send emergency alert to family."
    //   minimum touch target ensured by Box with requiredSize(120.dp)
}
```

### Screen Specifications

**`screens/auth/PhoneInputScreen.kt`**
- Dark background
- GuardianLink logo/name centered near top
- "Your phone number" label
- Row: "+91" text (non-editable, white) + TextField (10-digit number, numeric keyboard)
- "Send OTP" primary red button (full width)
- Loading state while waiting for Firebase
- Error text below input if invalid

**`screens/auth/OtpVerifyScreen.kt`**
- "Enter the 6-digit code sent to +91XXXXXXXXXX"
- Row of 6 single-digit TextField boxes
  - Auto-focus first box on render
  - Auto-advance on digit entry
  - Auto-submit when all 6 filled
  - Handle backspace to move to previous box
- "Verify" button (auto-triggers, can also tap)
- "Resend OTP" text button (enabled after 30-second cooldown)
- Loading state while verifying

**`screens/home/HomeScreen.kt`**

```
TopAppBar:
  Left: "GuardianLink" title
  Right: settings gear icon → navigate to /settings

Content (vertically stacked, centered):
  1. Rider name + avatar placeholder (👤 emoji or initial)
  2. Shift timer (only when ON_SHIFT or SOS_ACTIVE)
  3. Battery level bar
  4. SosButton (120dp, centered)
  5. "Hold 3 sec to confirm" hint text (only in ON_SHIFT)
  6. Row: [▶ Start Shift] / [■ End Shift] buttons (toggle)
  7. Contact summary: "Contacts: [Name 1], [Name 2] (+N more)"
     Tappable → navigate to contacts screen
  8. If IDLE and contactCount == 0:
     Warning card: "⚠️ Add emergency contacts before using SOS"
     [Add Contacts →] button

When SOS_ACTIVE:
  - SosButton changes to green ✓ SENT state
  - Show "SOS sent at 11:31 AM"
  - Show check-in timer countdown: "Auto follow-up in 9:45"
  - Large green "I'm Safe" button (full width, prominent)

BottomNavBar:
  Home | History | Contacts | Settings
```

**`screens/contacts/ContactsScreen.kt`**
- List of contacts with name, phone, relationship badge
- Swipe left on a contact: shows delete button
- FAB (+) to add new contact
- Add/Edit contact bottom sheet:
  - Name field
  - Phone field (validated, +91 prefix shown)
  - Relationship dropdown: Wife, Mother, Father, Friend, Sibling, Other
  - Save / Cancel buttons
- Max 5 contacts (show info: "You can add up to 5 contacts")

**`screens/settings/SettingsScreen.kt`**
- Profile section: name (editable), phone (read-only)
- Language section: toggle English / Hindi
- Safety section:
  - Battery optimization status (green "Optimized OFF" or red "Enable now")
    - If battery optimization is ON: show red card with "Tap to fix →" button
    - Button opens ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS intent
  - Test SOS button (outlined red) → sends test SOS + test SMS
- About section: version, GitHub link, MIT license text
- Logout button (red text)

**`screens/history/HistoryScreen.kt`**
- List of past SOS events from Room DB (merged with backend data)
- Each card shows: date, time, type badge, status badge, "View on Map" button
- "View on Map" → opens geo:lat,lng URI (opens Google Maps / any maps app)
- Empty state: "No SOS events yet. Stay safe! 🙏"

---

## Onboarding Flow

### `screens/onboarding/OnboardingScreen.kt`

Three-page swipeable onboarding (only shown on first launch):

Page 1: "Stay Safe, Every Ride" — illustration of rider + shield, explanation of the app
Page 2: "Your Family, Always Informed" — explanation of family dashboard
Page 3: "Works Even Without Internet" — explanation of SMS fallback

Each page has:
- Large emoji/icon centered
- Title (24sp, bold, white)
- Description (16sp, grey)
- Progress dots at bottom
- "Skip" text at top right
- "Next" / "Get Started" button

After onboarding: navigate to PhoneInputScreen. Set `ONBOARDING_COMPLETE = true` in DataStore.

---

## Permissions Request Flow

In `MainActivity.kt` or a dedicated `PermissionsViewModel`:

1. On first launch (after onboarding): request permissions in this order:
   a. `POST_NOTIFICATIONS` (Android 13+)
   b. `SEND_SMS`
   c. `ACCESS_FINE_LOCATION` + `ACCESS_COARSE_LOCATION`
   d. `ACCESS_BACKGROUND_LOCATION` (must be requested separately, after fine location)

2. For each permission:
   - Show rationale dialog BEFORE system prompt if shouldShowRequestPermissionRationale() returns true
   - Rationale for SMS: "GuardianLink needs SMS permission to alert your family when internet is unavailable. We never send SMS without your tap."
   - Rationale for Location: "GuardianLink needs location to share your position with family during emergencies."

3. After all permissions handled:
   - If SMS denied: show persistent warning card on HomeScreen
   - If Location denied: SOS will use last known location, show warning
   - Never block the user completely — they can still use the app with reduced functionality

---

## String Resources

### `res/values/strings.xml` (English)
```xml
<resources>
    <string name="app_name">GuardianLink</string>
    <string name="sos_button_label">SOS</string>
    <string name="sos_confirm_hint">Hold 3 sec to confirm</string>
    <string name="sos_sending">Sending SOS…</string>
    <string name="sos_sent">SOS Sent ✓</string>
    <string name="sos_sent_description">Help is on the way. Stay calm.</string>
    <string name="im_safe">I\'m Safe</string>
    <string name="start_shift">Start Shift</string>
    <string name="end_shift">End Shift</string>
    <string name="add_contact">Add Contact</string>
    <string name="no_contacts_warning">Add emergency contacts before using SOS</string>
    <string name="sms_permission_warning">SOS won\'t work without SMS permission. Tap to enable.</string>
    <string name="location_permission_warning">Location unavailable. SOS will use last known position.</string>
    <string name="test_sos">Test SOS</string>
    <string name="battery_optimization_warning">Battery optimization may stop GuardianLink. Tap to fix.</string>
    <string name="checkin_timer_label">Auto follow-up in</string>
    <string name="shift_active">Shift active</string>
    <string name="logout">Logout</string>
    <string name="settings">Settings</string>
    <string name="history">History</string>
    <string name="contacts">Contacts</string>
    <string name="home">Home</string>
    <string name="view_on_map">View on Map</string>
    <string name="no_events_yet">No SOS events yet. Stay safe! 🙏</string>
</resources>
```

### `res/values-hi/strings.xml` (Hindi — scaffold all strings)
```xml
<resources>
    <string name="app_name">गार्डियनलिंक</string>
    <string name="sos_button_label">SOS</string>
    <string name="sos_confirm_hint">3 सेकंड होल्ड करें</string>
    <string name="sos_sending">SOS भेजा जा रहा है…</string>
    <string name="sos_sent">SOS भेजा गया ✓</string>
    <string name="sos_sent_description">मदद आ रही है। शांत रहें।</string>
    <string name="im_safe">मैं सुरक्षित हूँ</string>
    <string name="start_shift">शिफ्ट शुरू करें</string>
    <string name="end_shift">शिफ्ट समाप्त करें</string>
    <string name="add_contact">संपर्क जोड़ें</string>
    <string name="no_contacts_warning">SOS उपयोग करने से पहले आपातकालीन संपर्क जोड़ें</string>
    <string name="sms_permission_warning">SMS अनुमति के बिना SOS काम नहीं करेगा। सक्षम करने के लिए टैप करें।</string>
    <string name="test_sos">SOS टेस्ट करें</string>
    <string name="logout">लॉग आउट</string>
    <string name="settings">सेटिंग्स</string>
    <string name="history">इतिहास</string>
    <string name="contacts">संपर्क</string>
    <string name="home">होम</string>
    <string name="view_on_map">मानचित्र पर देखें</string>
    <string name="no_events_yet">अभी तक कोई SOS घटना नहीं। सुरक्षित रहें! 🙏</string>
</resources>
```

---

## Tests

### `test/TriggerSosUseCaseTest.kt`
```kotlin
// Mock: SendSmsUseCase, GetLocationUseCase, SosRepository, UserPreferences

// Test 1: SMS always fires, even when backend throws exception
//   given: getLocation returns valid coords
//   given: backend throws IOException
//   when: execute() called
//   then: sendSmsUseCase.execute() was called exactly once
//   then: result is Success (not Error)

// Test 2: SMS fires when location unavailable (uses fallback coords)
//   given: getLocation throws exception
//   when: execute() called
//   then: result is Error (can't send without any location)

// Test 3: backendSynced = true when backend succeeds
//   given: everything works
//   when: execute()
//   then: result.backendSynced == true

// Test 4: backendSynced = false when backend fails
//   given: backend throws
//   when: execute()
//   then: result.backendSynced == false
//   then: smsSentCount > 0 (SMS succeeded independently)

// Test 5: result contains correct smsSentCount
//   given: 3 contacts, all SMS succeed
//   when: execute()
//   then: result.smsSentCount == 3
```

### `test/SendSmsUseCaseTest.kt`
```kotlin
// Mock: ContactRepository, SmsManager (via context mock)

// Test 1: sends SMS to all contacts
//   given: 2 contacts in Room DB
//   when: execute()
//   then: SmsManager.sendTextMessage or sendMultipartTextMessage called twice

// Test 2: returns NoContacts result when contact list is empty
//   given: 0 contacts
//   when: execute()
//   then: result.totalSent == 0

// Test 3: message format is correct
//   given: name="Ajay", lat=19.0760, lng=72.8777
//   when: execute()
//   then: SMS message contains "GUARDIANLINK" and "maps.google.com"
//   then: message length <= 320 chars

// Test 4: continues sending to other contacts if one fails
//   given: 3 contacts, SmsManager throws for contact #2
//   when: execute()
//   then: totalSent = 2, totalFailed = 1

// Test 5: handles SmsManager API level difference
//   test with Build.VERSION.SDK_INT = 31 (uses getSystemService)
//   test with Build.VERSION.SDK_INT = 29 (uses SmsManager.getDefault())
```

### `test/ContactRepositoryTest.kt`
```kotlin
// Use Room in-memory database for testing

// Test 1: insert and retrieve contact
// Test 2: delete contact
// Test 3: update contact
// Test 4: getCount returns correct number
// Test 5: getAllContactsOnce returns all contacts
```

---

## Build & Run Commands

```bash
cd android

# Copy local.properties
cp local.properties.example local.properties
# Edit: sdk.dir=<your android sdk path>

# Build debug APK (use for emulator/testing)
./gradlew assembleDebug

# APK location after build:
# android/app/build/outputs/apk/debug/app-debug.apk

# Run unit tests
./gradlew test

# Install on connected device/emulator
./gradlew installDebug

# Lint check
./gradlew lint

# Clean build
./gradlew clean assembleDebug
```

---

## Phase 3 Completion Checklist

Before finishing this session, verify all of these:

- [ ] `./gradlew assembleDebug` completes with BUILD SUCCESSFUL
- [ ] Zero Kotlin compilation errors
- [ ] Zero lint errors (warnings acceptable)
- [ ] App installs on Android 9+ emulator
- [ ] Splash screen → onboarding → phone auth flow works
- [ ] Contacts can be added, edited, deleted
- [ ] SOS button shows 3-second countdown animation
- [ ] After countdown: SMS code in `SendSmsUseCase.execute()` runs
- [ ] `SmsManager` API used correctly for both API 31+ and below
- [ ] `LocationForegroundService` starts when "Start Shift" tapped
- [ ] Persistent notification appears in notification drawer
- [ ] OEM battery optimization dialog shown on first run for Xiaomi/Samsung/Realme
- [ ] `CheckInWorker` is scheduled after SOS
- [ ] "I'm Safe" button cancels `CheckInWorker`
- [ ] SOS events saved to Room DB
- [ ] Hindi strings file exists and has all string keys
- [ ] `BackgroundLocation` permission requested separately from fine location
- [ ] `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` permission in manifest
- [ ] All 3 JUnit test files pass
- [ ] No hardcoded credentials or API keys in code
- [ ] `BuildConfig.DEBUG` guards around all sensitive logging
- [ ] APK size < 15 MB (check: `ls -lh app/build/outputs/apk/debug/app-debug.apk`)

---

*End of Phase 3 — Android App*
*Next: Run PHASE_4_docs_tests.md in a new Claude Code session*
