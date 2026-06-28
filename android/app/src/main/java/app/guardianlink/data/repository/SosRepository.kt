package app.guardianlink.data.repository

import android.content.Context
import androidx.work.*
import app.guardianlink.data.local.db.dao.SosEventDao
import app.guardianlink.data.local.db.entities.SosEventEntity
import app.guardianlink.data.remote.api.ApiService
import app.guardianlink.data.remote.dto.SosRequest
import app.guardianlink.domain.model.SosEvent
import app.guardianlink.service.CheckInWorker
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class SosRepository @Inject constructor(
    private val sosEventDao: SosEventDao,
    private val apiService: ApiService,
    @ApplicationContext private val context: Context
) {
    fun getAllEvents(): Flow<List<SosEvent>> =
        sosEventDao.getAllEvents().map { list -> list.map { it.toDomain() } }

    suspend fun saveLocal(entity: SosEventEntity) {
        sosEventDao.insert(entity)
    }

    suspend fun syncToBackend(latitude: Double, longitude: Double, incidentType: String) {
        val response = apiService.createSos(SosRequest(latitude, longitude, incidentType))
        if (!response.isSuccessful) {
            throw Exception("Backend sync failed: ${response.code()}")
        }
    }

    suspend fun resolveLocal(id: String) {
        sosEventDao.updateStatus(id, "resolved")
    }

    suspend fun resolveOnBackend(id: String) {
        apiService.resolveSos(id)
    }

    suspend fun getLatestActive(): SosEventEntity? =
        sosEventDao.getLatestActive()

    fun scheduleSyncRetry(sosId: String) {
        val data = workDataOf("sos_id" to sosId)
        val work = OneTimeWorkRequestBuilder<CheckInWorker>()
            .setInitialDelay(10, TimeUnit.MINUTES)
            .setInputData(data)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .addTag("check_in_$sosId")
            .build()
        WorkManager.getInstance(context).enqueue(work)
    }

    fun cancelCheckIn(sosId: String) {
        WorkManager.getInstance(context).cancelAllWorkByTag("check_in_$sosId")
    }

    private fun SosEventEntity.toDomain() = SosEvent(
        id = id,
        latitude = latitude,
        longitude = longitude,
        incidentType = incidentType,
        status = status,
        smsSent = smsSent,
        smsSentTo = smsSentTo?.split(",")?.filter { it.isNotBlank() } ?: emptyList(),
        createdAt = createdAt
    )
}
