package app.guardianlink.presentation.screens.home

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import app.guardianlink.R
import app.guardianlink.domain.usecase.TriggerSosUseCase
import app.guardianlink.presentation.components.SosButton
import app.guardianlink.presentation.components.StatusBadge
import app.guardianlink.presentation.theme.*
import java.text.SimpleDateFormat
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onNavigateToContacts: () -> Unit,
    onNavigateToHistory: () -> Unit,
    onNavigateToSettings: () -> Unit,
    viewModel: HomeViewModel = hiltViewModel()
) {
    val shiftState by viewModel.shiftState.collectAsState()
    val countdown by viewModel.countdownSeconds.collectAsState()
    val riderName by viewModel.riderName.collectAsState()
    val contactCount by viewModel.contactCount.collectAsState()
    val sosResult by viewModel.sosResult.collectAsState()
    val checkInSeconds by viewModel.checkInSeconds.collectAsState()

    Scaffold(
        containerColor = Grey900,
        topBar = {
            TopAppBar(
                title = { Text("GuardianLink", color = White, fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Grey900),
                actions = {
                    IconButton(onClick = onNavigateToSettings) {
                        Icon(Icons.Default.Settings, contentDescription = "Settings", tint = White)
                    }
                }
            )
        },
        bottomBar = {
            NavigationBar(containerColor = Grey800) {
                NavigationBarItem(
                    selected = true,
                    onClick = {},
                    icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                    label = { Text(stringResource(R.string.home)) },
                    colors = NavigationBarItemDefaults.colors(indicatorColor = Red700)
                )
                NavigationBarItem(
                    selected = false,
                    onClick = onNavigateToHistory,
                    icon = { Icon(Icons.Default.History, contentDescription = "History") },
                    label = { Text(stringResource(R.string.history)) }
                )
                NavigationBarItem(
                    selected = false,
                    onClick = onNavigateToContacts,
                    icon = { Icon(Icons.Default.Contacts, contentDescription = "Contacts") },
                    label = { Text(stringResource(R.string.contacts)) }
                )
                NavigationBarItem(
                    selected = false,
                    onClick = onNavigateToSettings,
                    icon = { Icon(Icons.Default.Settings, contentDescription = "Settings") },
                    label = { Text(stringResource(R.string.settings)) }
                )
            }
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Rider info
            Card(
                colors = CardDefaults.cardColors(containerColor = Grey800),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("👤", fontSize = 40.sp)
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text(
                            riderName ?: "Rider",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold
                        )
                        StatusBadge(shiftState)
                    }
                }
            }

            // No contacts warning
            if (contactCount == 0 && shiftState == ShiftState.IDLE) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Grey800.copy(alpha = 0.8f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("⚠️", fontSize = 24.sp)
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text(
                                stringResource(R.string.no_contacts_warning),
                                color = Amber700,
                                style = MaterialTheme.typography.bodyMedium
                            )
                            TextButton(onClick = onNavigateToContacts) {
                                Text("Add Contacts →", color = Red700)
                            }
                        }
                    }
                }
            }

            // SOS button
            SosButton(
                onSosTrigger = { viewModel.initiateSos() },
                onSosCancel = { viewModel.cancelSos() },
                countdownSeconds = countdown,
                isActive = shiftState == ShiftState.SOS_ACTIVE,
                enabled = shiftState == ShiftState.ON_SHIFT || shiftState == ShiftState.SOS_ACTIVE,
                modifier = Modifier.padding(vertical = 16.dp)
            )

            if (shiftState == ShiftState.ON_SHIFT && countdown < 0) {
                Text(
                    stringResource(R.string.sos_confirm_hint),
                    style = MaterialTheme.typography.bodyMedium,
                    color = GreyText
                )
            }

            // SOS active state
            if (shiftState == ShiftState.SOS_ACTIVE) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (sosResult is TriggerSosUseCase.Result.Success) {
                        val r = sosResult as TriggerSosUseCase.Result.Success
                        Text(
                            "SOS sent at ${SimpleDateFormat("hh:mm a", Locale.getDefault()).format(Date())}",
                            color = Green500,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            "SMS sent to ${r.smsSentCount} contact(s)",
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }

                    checkInSeconds?.let { seconds ->
                        val min = seconds / 60
                        val sec = seconds % 60
                        Text(
                            "${stringResource(R.string.checkin_timer_label)} ${min}:${sec.toString().padStart(2, '0')}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Amber700
                        )
                    }

                    Button(
                        onClick = { viewModel.confirmSafe() },
                        colors = ButtonDefaults.buttonColors(containerColor = Green500),
                        modifier = Modifier.fillMaxWidth().height(56.dp)
                    ) {
                        Text(stringResource(R.string.im_safe), fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            // Shift controls
            if (shiftState != ShiftState.SOS_ACTIVE) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    if (shiftState == ShiftState.IDLE || shiftState == ShiftState.RESOLVED) {
                        Button(
                            onClick = { viewModel.startShift() },
                            colors = ButtonDefaults.buttonColors(containerColor = Green500),
                            modifier = Modifier.weight(1f).height(48.dp)
                        ) {
                            Text(stringResource(R.string.start_shift))
                        }
                    } else {
                        Button(
                            onClick = { viewModel.endShift() },
                            colors = ButtonDefaults.buttonColors(containerColor = Grey800),
                            modifier = Modifier.weight(1f).height(48.dp)
                        ) {
                            Text(stringResource(R.string.end_shift))
                        }
                    }
                }
            }

            // Contact summary
            if (contactCount > 0) {
                TextButton(onClick = onNavigateToContacts) {
                    Text("Contacts: $contactCount emergency contact(s) →", color = GreyText)
                }
            }
        }
    }
}
