package app.guardianlink.data.local.prefs

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "user_prefs")

@Singleton
class UserPreferences @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private object Keys {
        val TOKEN = stringPreferencesKey("auth_token")
        val PHONE = stringPreferencesKey("phone_number")
        val NAME = stringPreferencesKey("rider_name")
        val SHIFT_ACTIVE = booleanPreferencesKey("shift_active")
        val ONBOARDING_COMPLETE = booleanPreferencesKey("onboarding_complete")
        val BATTERY_OPT_SHOWN = booleanPreferencesKey("battery_opt_shown")
    }

    val token: Flow<String?> = context.dataStore.data.map { it[Keys.TOKEN] }
    val phone: Flow<String?> = context.dataStore.data.map { it[Keys.PHONE] }
    val name: Flow<String?> = context.dataStore.data.map { it[Keys.NAME] }
    val shiftActive: Flow<Boolean> = context.dataStore.data.map { it[Keys.SHIFT_ACTIVE] ?: false }
    val onboardingComplete: Flow<Boolean> = context.dataStore.data.map { it[Keys.ONBOARDING_COMPLETE] ?: false }
    val batteryOptShown: Flow<Boolean> = context.dataStore.data.map { it[Keys.BATTERY_OPT_SHOWN] ?: false }

    suspend fun setToken(token: String) {
        context.dataStore.edit { it[Keys.TOKEN] = token }
    }

    suspend fun setPhone(phone: String) {
        context.dataStore.edit { it[Keys.PHONE] = phone }
    }

    suspend fun setName(name: String) {
        context.dataStore.edit { it[Keys.NAME] = name }
    }

    suspend fun setShiftActive(active: Boolean) {
        context.dataStore.edit { it[Keys.SHIFT_ACTIVE] = active }
    }

    suspend fun setOnboardingComplete(complete: Boolean) {
        context.dataStore.edit { it[Keys.ONBOARDING_COMPLETE] = complete }
    }

    suspend fun setBatteryOptShown(shown: Boolean) {
        context.dataStore.edit { it[Keys.BATTERY_OPT_SHOWN] = shown }
    }

    suspend fun clear() {
        context.dataStore.edit { it.clear() }
    }
}
