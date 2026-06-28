package app.guardianlink.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class LocationRequest(
    val latitude: Double,
    val longitude: Double,
    val accuracy: Float? = null,
    val speed: Float? = null,
    val battery_level: Int? = null
)

@Serializable
data class ContactDto(
    val id: String,
    val name: String,
    val phone: String,
    val relationship: String?
)

@Serializable
data class ContactCreateDto(
    val name: String,
    val phone: String,
    val relationship: String?
)
