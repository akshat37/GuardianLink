package app.guardianlink.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class SosResponse(
    val id: String,
    val latitude: Double,
    val longitude: Double,
    val incident_type: String,
    val status: String,
    val created_at: String
)
