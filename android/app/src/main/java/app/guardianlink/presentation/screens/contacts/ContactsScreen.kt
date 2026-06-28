package app.guardianlink.presentation.screens.contacts

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import app.guardianlink.R
import app.guardianlink.domain.model.Contact
import app.guardianlink.presentation.components.ContactCard
import app.guardianlink.presentation.theme.*

private val RELATIONSHIPS = listOf("Wife", "Mother", "Father", "Friend", "Sibling", "Other")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ContactsScreen(
    onNavigateBack: () -> Unit,
    viewModel: ContactsViewModel = hiltViewModel()
) {
    val contacts by viewModel.contacts.collectAsState()
    val error by viewModel.error.collectAsState()
    var showSheet by remember { mutableStateOf(false) }
    var editingContact by remember { mutableStateOf<Contact?>(null) }

    Scaffold(
        containerColor = Grey900,
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.contacts)) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = White)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Grey900,
                    titleContentColor = White
                )
            )
        },
        floatingActionButton = {
            if (contacts.size < 5) {
                FloatingActionButton(
                    onClick = {
                        editingContact = null
                        showSheet = true
                    },
                    containerColor = Red700
                ) {
                    Icon(Icons.Default.Add, contentDescription = "Add contact", tint = White)
                }
            }
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 16.dp)
        ) {
            Text(
                "You can add up to 5 contacts",
                style = MaterialTheme.typography.bodyMedium,
                color = GreyText,
                modifier = Modifier.padding(vertical = 8.dp)
            )

            error?.let { err ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = Red700.copy(alpha = 0.2f)),
                    modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(err, color = Red400, modifier = Modifier.weight(1f))
                        IconButton(onClick = { viewModel.clearError() }) {
                            Icon(Icons.Default.Close, contentDescription = "Dismiss", tint = Red400)
                        }
                    }
                }
            }

            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(contacts, key = { it.id }) { contact ->
                    ContactCard(
                        contact = contact,
                        onEdit = {
                            editingContact = contact
                            showSheet = true
                        },
                        onDelete = { viewModel.deleteContact(contact) }
                    )
                }
            }
        }
    }

    if (showSheet) {
        ContactBottomSheet(
            contact = editingContact,
            onSave = { name, phone, rel ->
                if (editingContact != null) {
                    viewModel.updateContact(editingContact!!.copy(name = name, phone = phone, relationship = rel))
                } else {
                    viewModel.addContact(name, phone, rel)
                }
                showSheet = false
            },
            onDismiss = { showSheet = false }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ContactBottomSheet(
    contact: Contact?,
    onSave: (String, String, String?) -> Unit,
    onDismiss: () -> Unit
) {
    var name by remember { mutableStateOf(contact?.name ?: "") }
    var phone by remember { mutableStateOf(contact?.phone ?: "") }
    var relationship by remember { mutableStateOf(contact?.relationship ?: RELATIONSHIPS[0]) }
    var expanded by remember { mutableStateOf(false) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = Grey800
    ) {
        Column(
            modifier = Modifier.padding(24.dp).navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                if (contact == null) "Add Contact" else "Edit Contact",
                style = MaterialTheme.typography.titleLarge
            )

            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text(stringResource(R.string.name)) },
                modifier = Modifier.fillMaxWidth(),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = Red700,
                    focusedLabelColor = Red700,
                    focusedTextColor = White,
                    unfocusedTextColor = White,
                    unfocusedBorderColor = GreyText,
                    unfocusedLabelColor = GreyText
                )
            )

            Row(verticalAlignment = Alignment.CenterVertically) {
                Surface(color = Grey900, shape = MaterialTheme.shapes.small) {
                    Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(horizontal = 12.dp, vertical = 18.dp)) {
                        Text("+91", color = GreyText)
                    }
                }
                Spacer(Modifier.width(8.dp))
                OutlinedTextField(
                    value = phone,
                    onValueChange = { if (it.length <= 10) phone = it },
                    label = { Text(stringResource(R.string.phone_number)) },
                    modifier = Modifier.weight(1f),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Red700,
                        focusedLabelColor = Red700,
                        focusedTextColor = White,
                        unfocusedTextColor = White,
                        unfocusedBorderColor = GreyText,
                        unfocusedLabelColor = GreyText
                    )
                )
            }

            ExposedDropdownMenuBox(
                expanded = expanded,
                onExpandedChange = { expanded = it }
            ) {
                OutlinedTextField(
                    value = relationship,
                    onValueChange = {},
                    readOnly = true,
                    label = { Text(stringResource(R.string.relationship)) },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
                    modifier = Modifier.fillMaxWidth().menuAnchor(),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Red700,
                        focusedTextColor = White,
                        unfocusedTextColor = White,
                        unfocusedBorderColor = GreyText,
                        unfocusedLabelColor = GreyText,
                        focusedLabelColor = Red700
                    )
                )
                ExposedDropdownMenu(
                    expanded = expanded,
                    onDismissRequest = { expanded = false },
                    containerColor = Grey800
                ) {
                    RELATIONSHIPS.forEach { rel ->
                        DropdownMenuItem(
                            text = { Text(rel, color = White) },
                            onClick = {
                                relationship = rel
                                expanded = false
                            }
                        )
                    }
                }
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                OutlinedButton(
                    onClick = onDismiss,
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = GreyText)
                ) {
                    Text(stringResource(R.string.cancel))
                }
                Button(
                    onClick = { onSave(name, phone, relationship) },
                    enabled = name.isNotBlank() && phone.length == 10,
                    colors = ButtonDefaults.buttonColors(containerColor = Red700),
                    modifier = Modifier.weight(1f)
                ) {
                    Text(stringResource(R.string.save))
                }
            }
        }
    }
}
