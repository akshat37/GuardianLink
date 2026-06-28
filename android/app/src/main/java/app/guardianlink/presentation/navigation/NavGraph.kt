package app.guardianlink.presentation.navigation

import androidx.compose.runtime.Composable
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import app.guardianlink.presentation.screens.auth.AuthViewModel
import app.guardianlink.presentation.screens.auth.OtpVerifyScreen
import app.guardianlink.presentation.screens.auth.PhoneInputScreen
import app.guardianlink.presentation.screens.contacts.ContactsScreen
import app.guardianlink.presentation.screens.history.HistoryScreen
import app.guardianlink.presentation.screens.home.HomeScreen
import app.guardianlink.presentation.screens.onboarding.OnboardingScreen
import app.guardianlink.presentation.screens.settings.SettingsScreen
import app.guardianlink.presentation.screens.splash.SplashScreen

object Routes {
    const val SPLASH = "splash"
    const val ONBOARDING = "onboarding"
    const val PHONE_INPUT = "phone_input"
    const val OTP_VERIFY = "otp_verify"
    const val HOME = "home"
    const val CONTACTS = "contacts"
    const val HISTORY = "history"
    const val SETTINGS = "settings"
}

@Composable
fun NavGraph() {
    val navController = rememberNavController()

    NavHost(navController = navController, startDestination = Routes.SPLASH) {
        composable(Routes.SPLASH) {
            SplashScreen(
                onNavigateToOnboarding = {
                    navController.navigate(Routes.ONBOARDING) {
                        popUpTo(Routes.SPLASH) { inclusive = true }
                    }
                },
                onNavigateToHome = {
                    navController.navigate(Routes.HOME) {
                        popUpTo(Routes.SPLASH) { inclusive = true }
                    }
                },
                onNavigateToPhoneInput = {
                    navController.navigate(Routes.PHONE_INPUT) {
                        popUpTo(Routes.SPLASH) { inclusive = true }
                    }
                }
            )
        }

        composable(Routes.ONBOARDING) {
            OnboardingScreen(
                onComplete = {
                    navController.navigate(Routes.PHONE_INPUT) {
                        popUpTo(Routes.ONBOARDING) { inclusive = true }
                    }
                }
            )
        }

        composable(Routes.PHONE_INPUT) {
            val authViewModel: AuthViewModel = hiltViewModel()
            PhoneInputScreen(
                viewModel = authViewModel,
                onNavigateToOtp = { navController.navigate(Routes.OTP_VERIFY) }
            )
        }

        composable(Routes.OTP_VERIFY) {
            val authViewModel: AuthViewModel = hiltViewModel()
            OtpVerifyScreen(
                viewModel = authViewModel,
                onNavigateToHome = {
                    navController.navigate(Routes.HOME) {
                        popUpTo(Routes.PHONE_INPUT) { inclusive = true }
                    }
                },
                onNavigateBack = { navController.popBackStack() }
            )
        }

        composable(Routes.HOME) {
            HomeScreen(
                onNavigateToContacts = { navController.navigate(Routes.CONTACTS) },
                onNavigateToHistory = { navController.navigate(Routes.HISTORY) },
                onNavigateToSettings = { navController.navigate(Routes.SETTINGS) }
            )
        }

        composable(Routes.CONTACTS) {
            ContactsScreen(onNavigateBack = { navController.popBackStack() })
        }

        composable(Routes.HISTORY) {
            HistoryScreen(onNavigateBack = { navController.popBackStack() })
        }

        composable(Routes.SETTINGS) {
            SettingsScreen(
                onNavigateBack = { navController.popBackStack() },
                onLogout = {
                    navController.navigate(Routes.PHONE_INPUT) {
                        popUpTo(0) { inclusive = true }
                    }
                }
            )
        }
    }
}
