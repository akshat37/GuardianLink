package app.guardianlink.presentation.screens.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.guardianlink.presentation.theme.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun OtpVerifyScreen(
    viewModel: AuthViewModel,
    onNavigateToHome: () -> Unit,
    onNavigateBack: () -> Unit
) {
    val state by viewModel.state.collectAsState()
    val phone by viewModel.phone.collectAsState()
    val digits = remember { mutableStateListOf("", "", "", "", "", "") }
    val focusRequesters = remember { List(6) { FocusRequester() } }
    val scope = rememberCoroutineScope()
    var resendTimer by remember { mutableIntStateOf(30) }
    var canResend by remember { mutableStateOf(false) }

    LaunchedEffect(state) {
        if (state is AuthViewModel.AuthState.Success) onNavigateToHome()
    }

    LaunchedEffect(Unit) {
        focusRequesters[0].requestFocus()
        while (resendTimer > 0) {
            delay(1000)
            resendTimer--
        }
        canResend = true
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Grey900)
            .padding(horizontal = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Spacer(Modifier.height(56.dp))
        IconButton(onClick = onNavigateBack, modifier = Modifier.align(Alignment.Start)) {
            Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = White)
        }
        Spacer(Modifier.height(16.dp))
        Text(
            "Enter the 6-digit code\nsent to +91$phone",
            style = MaterialTheme.typography.bodyLarge,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(32.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            digits.forEachIndexed { index, digit ->
                OutlinedTextField(
                    value = digit,
                    onValueChange = { value ->
                        val char = value.filter { it.isDigit() }.lastOrNull()?.toString() ?: ""
                        digits[index] = char
                        if (char.isNotEmpty() && index < 5) {
                            focusRequesters[index + 1].requestFocus()
                        }
                        if (digits.all { it.isNotEmpty() }) {
                            viewModel.verifyOtp(digits.joinToString(""))
                        }
                    },
                    modifier = Modifier
                        .width(48.dp)
                        .focusRequester(focusRequesters[index]),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    singleLine = true,
                    textStyle = LocalTextStyle.current.copy(
                        textAlign = TextAlign.Center,
                        fontSize = 20.sp,
                        color = White
                    ),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Red700,
                        unfocusedBorderColor = GreyText,
                        cursorColor = Red700
                    )
                )
            }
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
            onClick = { viewModel.verifyOtp(digits.joinToString("")) },
            enabled = digits.all { it.isNotEmpty() } && !isLoading,
            colors = ButtonDefaults.buttonColors(containerColor = Red700),
            modifier = Modifier.fillMaxWidth().height(56.dp)
        ) {
            if (isLoading) {
                CircularProgressIndicator(color = White, modifier = Modifier.size(24.dp))
            } else {
                Text("Verify", fontSize = 18.sp)
            }
        }

        Spacer(Modifier.height(16.dp))
        TextButton(
            onClick = { /* resend logic: navigate back and re-send */ onNavigateBack() },
            enabled = canResend
        ) {
            Text(
                if (canResend) "Resend OTP" else "Resend in ${resendTimer}s",
                color = if (canResend) Red700 else GreyText
            )
        }
    }
}
