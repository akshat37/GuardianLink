package app.guardianlink.presentation.screens.splash

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import app.guardianlink.presentation.theme.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first

@Composable
fun SplashScreen(
    onNavigateToOnboarding: () -> Unit,
    onNavigateToHome: () -> Unit,
    onNavigateToPhoneInput: () -> Unit,
    viewModel: SplashViewModel = hiltViewModel()
) {
    LaunchedEffect(Unit) {
        delay(1200)
        val onboardingDone = viewModel.userPreferences.onboardingComplete.first()
        val token = viewModel.userPreferences.token.first()

        when {
            !onboardingDone -> onNavigateToOnboarding()
            token != null -> onNavigateToHome()
            else -> onNavigateToPhoneInput()
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Grey900),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(text = "🛡️", fontSize = 72.sp)
            Text(
                text = "GuardianLink",
                style = MaterialTheme.typography.titleLarge.copy(
                    color = Red700,
                    fontSize = 28.sp,
                    fontWeight = FontWeight.ExtraBold
                )
            )
            Text(
                text = "Safety for every ride",
                style = MaterialTheme.typography.bodyMedium
            )
        }
    }
}
