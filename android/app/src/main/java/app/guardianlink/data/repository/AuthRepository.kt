package app.guardianlink.data.repository

import app.guardianlink.data.local.prefs.UserPreferences
import app.guardianlink.data.remote.api.ApiService
import app.guardianlink.data.remote.dto.OtpVerifyRequest
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.PhoneAuthCredential
import kotlinx.coroutines.tasks.await
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AuthRepository @Inject constructor(
    private val apiService: ApiService,
    private val userPreferences: UserPreferences,
    private val firebaseAuth: FirebaseAuth
) {
    suspend fun verifyOtpAndLogin(phone: String, credential: PhoneAuthCredential): Result<Unit> {
        return try {
            val authResult = firebaseAuth.signInWithCredential(credential).await()
            val firebaseToken = authResult.user?.getIdToken(false)?.await()?.token
                ?: return Result.failure(Exception("Failed to get Firebase token"))

            val response = apiService.verifyOtp(
                OtpVerifyRequest(phone = phone, otp = "", firebaseToken = firebaseToken)
            )

            if (response.isSuccessful) {
                val token = response.body()?.access_token
                    ?: return Result.failure(Exception("No token in response"))
                userPreferences.setToken(token)
                userPreferences.setPhone(phone)
                fetchAndSaveUserProfile()
                Result.success(Unit)
            } else {
                Result.failure(Exception("Server auth failed: ${response.code()}"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private suspend fun fetchAndSaveUserProfile() {
        val response = apiService.getMe()
        if (response.isSuccessful) {
            response.body()?.name?.let { userPreferences.setName(it) }
        }
    }

    suspend fun logout() {
        firebaseAuth.signOut()
        userPreferences.clear()
    }
}
