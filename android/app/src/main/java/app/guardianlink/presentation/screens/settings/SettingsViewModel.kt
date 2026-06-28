package app.guardianlink.presentation.screens.settings

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.guardianlink.data.local.prefs.UserPreferences
import app.guardianlink.data.repository.AuthRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class SettingsViewModel @Inject constructor(
    val userPreferences: UserPreferences,
    private val authRepository: AuthRepository
) : ViewModel() {

    val phone: StateFlow<String?> = userPreferences.phone
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val name: StateFlow<String?> = userPreferences.name
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    fun updateName(name: String) {
        viewModelScope.launch { userPreferences.setName(name) }
    }

    fun logout(onLoggedOut: () -> Unit) {
        viewModelScope.launch {
            authRepository.logout()
            onLoggedOut()
        }
    }
}
