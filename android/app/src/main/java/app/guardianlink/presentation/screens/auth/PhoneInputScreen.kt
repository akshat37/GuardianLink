package app.guardianlink.presentation.screens.auth

import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.guardianlink.presentation.theme.*

@Composable
fun PhoneInputScreen(
    viewModel: AuthViewModel,
    onNavigateToOtp: () -> Unit
) {
    val state by viewModel.state.collectAsState()
    val phone by viewModel.phone.collectAsState()
    val context = LocalContext.current
    val activity = context as? android.app.Activity

    LaunchedEffect(state) {
        if (state is AuthViewModel.AuthState.OtpSent) {
            onNavigateToOtp()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Grey900)
            .padding(horizontal = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text("🛡️", fontSize = 72.sp)
        Spacer(Modifier.height(8.dp))
        Text(
            "GuardianLink",
            style = MaterialTheme.typography.titleLarge.copy(
                color = Red700,
                fontSize = 28.sp,
                fontWeight = FontWeight.ExtraBold
            )
        )
        Spacer(Modifier.height(48.dp))

        Text(
            "Your phone number",
            style = MaterialTheme.typography.bodyLarge,
            modifier = Modifier.align(Alignment.Start)
        )
        Spacer(Modifier.height(8.dp))

        Row(verticalAlignment = Alignment.CenterVertically) {
            Surface(
                shape = MaterialTheme.shapes.small,
                color = Grey800,
                modifier = Modifier.height(56.dp)
            ) {
                Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(horizontal = 12.dp)) {
                    Text("+91", color = White, fontWeight = FontWeight.Bold)
                }
            }
            Spacer(Modifier.width(8.dp))
            OutlinedTextField(
                value = phone,
                onValueChange = { if (it.length <= 10) viewModel.updatePhone(it) },
                modifier = Modifier.weight(1f),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = Red700,
                    unfocusedBorderColor = GreyText,
                    focusedTextColor = White,
                    unfocusedTextColor = White,
                    cursorColor = Red700
                ),
                placeholder = { Text("10-digit number", color = GreyText) }
            )
        }

        if (state is AuthViewModel.AuthState.Error) {
            Spacer(Modifier.height(8.dp))
            Text(
                (state as AuthViewModel.AuthState.Error).message,
                color = Red400,
                style = MaterialTheme.typography.bodyMedium
            )
        }

        Spacer(Modifier.height(32.dp))

        val isLoading = state is AuthViewModel.AuthState.Loading
        Button(
            onClick = { activity?.let { viewModel.sendOtp(it) } },
            enabled = phone.length == 10 && !isLoading,
            colors = ButtonDefaults.buttonColors(containerColor = Red700),
            modifier = Modifier
                .fillMaxWidth()
                .height(56.dp)
        ) {
            if (isLoading) {
                CircularProgressIndicator(color = White, modifier = Modifier.size(24.dp))
            } else {
                Text("Send OTP", fontSize = 18.sp)
            }
        }
    }
}
