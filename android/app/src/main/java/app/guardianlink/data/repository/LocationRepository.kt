package app.guardianlink.data.repository

import app.guardianlink.data.remote.api.ApiService
import app.guardianlink.data.remote.dto.LocationRequest
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class LocationRepository @Inject constructor(
    private val apiService: ApiService
) {
    suspend fun updateLocation(
        latitude: Double,
        longitude: Double,
        accuracy: Float? = null,
        speed: Float? = null,
        batteryLevel: Int? = null
    ) {
        try {
            apiService.updateLocation(
                LocationRequest(
                    latitude = latitude,
                    longitude = longitude,
                    accuracy = accuracy,
                    speed = speed,
                    battery_level = batteryLevel
                )
            )
        } catch (e: Exception) {
            // Non-critical — location updates are best-effort
        }
    }
}
