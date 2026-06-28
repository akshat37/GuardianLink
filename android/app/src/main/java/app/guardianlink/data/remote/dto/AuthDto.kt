package app.guardianlink.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class OtpRequest(val phone: String)

@Serializable
data class OtpResponse(val message: String)

@Serializable
data class OtpVerifyRequest(val phone: String, val otp: String, val firebaseToken: String)

@Serializable
data class TokenResponse(val access_token: String, val token_type: String)

@Serializable
data class UserDto(
    val id: String,
    val phone: String,
    val name: String?,
    val role: String
)
