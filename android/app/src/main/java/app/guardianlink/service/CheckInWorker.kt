package app.guardianlink.service

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import app.guardianlink.data.local.prefs.UserPreferences
import app.guardianlink.data.repository.ContactRepository
import app.guardianlink.data.repository.SosRepository
import app.guardianlink.domain.usecase.SendSmsUseCase
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import kotlinx.coroutines.flow.first

@HiltWorker
class CheckInWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted params: WorkerParameters,
    private val sosRepository: SosRepository,
    private val sendSmsUseCase: SendSmsUseCase,
    private val userPreferences: UserPreferences
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val activeSos = sosRepository.getLatestActive() ?: return Result.success()

        val riderName = userPreferences.name.first() ?: "the rider"
        val message = "GUARDIANLINK FOLLOW-UP: $riderName has not confirmed safety. Please check on them."

        val contacts = sendSmsUseCase.execute(
            latitude = activeSos.latitude,
            longitude = activeSos.longitude,
            riderName = riderName,
            incidentType = "FOLLOW_UP"
        )

        return if (contacts.totalSent > 0) Result.success() else Result.retry()
    }
}
