package app.guardianlink.domain.usecase

import android.content.Context
import com.google.android.gms.location.CurrentLocationRequest
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeout
import javax.inject.Inject
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

class GetLocationUseCase @Inject constructor(
    @ApplicationContext private val context: Context
) {
    data class LocationResult(val latitude: Double, val longitude: Double)

    @Suppress("MissingPermission")
    suspend fun getCurrentLocation(): LocationResult {
        val client = LocationServices.getFusedLocationProviderClient(context)

        return try {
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
            getLastKnownLocation(client)
                ?: throw Exception("Location unavailable. SMS will be sent without coordinates.")
        }
    }

    @Suppress("MissingPermission")
    private suspend fun getLastKnownLocation(
        client: com.google.android.gms.location.FusedLocationProviderClient
    ): LocationResult? {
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
