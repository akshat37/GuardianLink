package app.guardianlink.presentation.screens.home

import android.content.Context
import android.content.Intent
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.work.*
import app.guardianlink.data.local.prefs.UserPreferences
import app.guardianlink.data.repository.ContactRepository
import app.guardianlink.data.repository.SosRepository
import app.guardianlink.domain.usecase.TriggerSosUseCase
import app.guardianlink.service.CheckInWorker
import app.guardianlink.service.LocationForegroundService
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.util.concurrent.TimeUnit
import javax.inject.Inject

enum class ShiftState { IDLE, ON_SHIFT, SOS_ACTIVE, RESOLVED }

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val triggerSosUseCase: TriggerSosUseCase,
    private val userPreferences: UserPreferences,
    private val sosRepository: SosRepository,
    private val contactRepository: ContactRepository,
    @ApplicationContext private val context: Context
) : ViewModel() {

    private val _shiftState = MutableStateFlow(ShiftState.IDLE)
    val shiftState: StateFlow<ShiftState> = _shiftState.asStateFlow()

    private val _countdownSeconds = MutableStateFlow(-1)
    val countdownSeconds: StateFlow<Int> = _countdownSeconds.asStateFlow()

    private val _sosResult = MutableStateFlow<TriggerSosUseCase.Result?>(null)
    val sosResult: StateFlow<TriggerSosUseCase.Result?> = _sosResult.asStateFlow()

    private val _checkInSeconds = MutableStateFlow<Int?>(null)
    val checkInSeconds: StateFlow<Int?> = _checkInSeconds.asStateFlow()

    val riderName: StateFlow<String?> = userPreferences.name
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val contactCount: StateFlow<Int> = contactRepository.getAllContacts()
        .map { it.size }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    private var countdownJob: Job? = null
    private var checkInTimerJob: Job? = null
    private var activeSosId: String? = null

    fun initiateSos() {
        if (_shiftState.value != ShiftState.ON_SHIFT) return
        countdownJob?.cancel()
        countdownJob = viewModelScope.launch {
            for (i in 3 downTo 1) {
                _countdownSeconds.value = i
                delay(1000)
            }
            _countdownSeconds.value = 0
            triggerSos()
        }
    }

    fun cancelSos() {
        countdownJob?.cancel()
        _countdownSeconds.value = -1
    }

    private fun triggerSos() {
        viewModelScope.launch {
            val result = triggerSosUseCase.execute("SOS")
            _shiftState.value = ShiftState.SOS_ACTIVE
            _sosResult.value = result
            _countdownSeconds.value = -1
            activeSosId = sosRepository.getLatestActive()?.id
            startCheckInTimer()
        }
    }

    private fun startCheckInTimer() {
        checkInTimerJob?.cancel()
        checkInTimerJob = viewModelScope.launch {
            var remaining = 10 * 60
            while (remaining > 0) {
                _checkInSeconds.value = remaining
                delay(1000)
                remaining--
            }
            _checkInSeconds.value = 0
        }
    }

    fun confirmSafe() {
        checkInTimerJob?.cancel()
        _checkInSeconds.value = null
        activeSosId?.let { id ->
            viewModelScope.launch {
                sosRepository.resolveLocal(id)
                try { sosRepository.resolveOnBackend(id) } catch (_: Exception) {}
                sosRepository.cancelCheckIn(id)
            }
        }
        _shiftState.value = ShiftState.RESOLVED
    }

    fun startShift() {
        _shiftState.value = ShiftState.ON_SHIFT
        val intent = Intent(context, LocationForegroundService::class.java)
        context.startForegroundService(intent)
        viewModelScope.launch { userPreferences.setShiftActive(true) }
    }

    fun endShift() {
        _shiftState.value = ShiftState.IDLE
        val intent = Intent(context, LocationForegroundService::class.java).apply {
            action = LocationForegroundService.ACTION_STOP
        }
        context.startService(intent)
        viewModelScope.launch { userPreferences.setShiftActive(false) }
    }
}
