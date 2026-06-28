package app.guardianlink.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class SosRequest(
    val latitude: Double,
    val longitude: Double,
    val incident_type: String
)
