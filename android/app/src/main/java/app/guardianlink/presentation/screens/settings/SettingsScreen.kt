package app.guardianlink.presentation.screens.settings

import android.content.Intent
import android.net.Uri
import android.os.PowerManager
import android.provider.Settings
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import app.guardianlink.R
import app.guardianlink.presentation.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    onNavigateBack: () -> Unit,
    onLogout: () -> Unit,
    viewModel: SettingsViewModel = hiltViewModel()
) {
    val context = LocalContext.current
    val phone by viewModel.phone.collectAsState()
    val name by viewModel.name.collectAsState()
    var editableName by remember(name) { mutableStateOf(name ?: "") }

    val pm = context.getSystemService(PowerManager::class.java)
    val isBatteryOptIgnored = pm.isIgnoringBatteryOptimizations(context.packageName)

    Scaffold(
        containerColor = Grey900,
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.settings)) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = White)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Grey900, titleContentColor = White)
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Profile section
            SettingsSection("Profile") {
                OutlinedTextField(
                    value = editableName,
                    onValueChange = { editableName = it },
                    label = { Text("Name") },
                    modifier = Modifier.fillMaxWidth(),
                    colors = settingsTextFieldColors(),
                    trailingIcon = {
                        TextButton(onClick = { viewModel.updateName(editableName) }) {
                            Text("Save", color = Red700)
                        }
                    }
                )
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(
                    value = phone ?: "",
                    onValueChange = {},
                    readOnly = true,
                    label = { Text("Phone (read-only)") },
                    modifier = Modifier.fillMaxWidth(),
                    colors = settingsTextFieldColors()
                )
            }

            // Safety section
            SettingsSection("Safety") {
                // Battery optimization card
                if (!isBatteryOptIgnored) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Red700.copy(alpha = 0.15f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(
                                stringResource(R.string.battery_optimization_warning),
                                color = Red400,
                                style = MaterialTheme.typography.bodyMedium
                            )
                            TextButton(
                                onClick = {
                                    val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                                        data = Uri.parse("package:${context.packageName}")
                                    }
                                    context.startActivity(intent)
                                }
                            ) {
                                Text("Tap to fix →", color = Red700)
                            }
                        }
                    }
                } else {
                    Text("Battery optimization: OFF ✓", color = Green500, fontWeight = FontWeight.Bold)
                }

                Spacer(Modifier.height(8.dp))
                OutlinedButton(
                    onClick = { /* Test SOS: navigates to SOS flow in test mode */ },
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Red700),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(stringResource(R.string.test_sos))
                }
            }

            // About section
            SettingsSection("About") {
                Text("Version 1.0.0", style = MaterialTheme.typography.bodyMedium, color = GreyText)
                Text("MIT License — Open Source", style = MaterialTheme.typography.bodyMedium, color = GreyText)
            }

            // Logout
            Spacer(Modifier.height(8.dp))
            TextButton(
                onClick = { viewModel.logout(onLogout) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(stringResource(R.string.logout), color = Red400, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun SettingsSection(title: String, content: @Composable ColumnScope.() -> Unit) {
    Column {
        Text(title, style = MaterialTheme.typography.labelLarge, color = GreyText)
        Spacer(Modifier.height(8.dp))
        Card(
            colors = CardDefaults.cardColors(containerColor = Grey800),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), content = content)
        }
    }
}

@Composable
private fun settingsTextFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = Red700,
    focusedLabelColor = Red700,
    focusedTextColor = White,
    unfocusedTextColor = White,
    unfocusedBorderColor = GreyText,
    unfocusedLabelColor = GreyText,
    disabledTextColor = GreyText,
    disabledBorderColor = GreyText,
    disabledLabelColor = GreyText
)
