package app.guardianlink.data.remote.api

import app.guardianlink.data.remote.dto.*
import retrofit2.Response
import retrofit2.http.*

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
