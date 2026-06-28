package app.guardianlink.presentation.screens.splash

import androidx.lifecycle.ViewModel
import app.guardianlink.data.local.prefs.UserPreferences
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject

@HiltViewModel
class SplashViewModel @Inject constructor(
    val userPreferences: UserPreferences
) : ViewModel()
