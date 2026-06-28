package app.guardianlink.presentation.screens.contacts

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.guardianlink.domain.model.Contact
import app.guardianlink.domain.usecase.ManageContactsUseCase
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.util.UUID
import javax.inject.Inject

@HiltViewModel
class ContactsViewModel @Inject constructor(
    private val manageContactsUseCase: ManageContactsUseCase
) : ViewModel() {

    val contacts: StateFlow<List<Contact>> = manageContactsUseCase.getContacts()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    fun addContact(name: String, phone: String, relationship: String?) {
        val contact = Contact(UUID.randomUUID().toString(), name, phone, relationship)
        viewModelScope.launch {
            val result = manageContactsUseCase.addContact(contact)
            if (result.isFailure) {
                _error.value = result.exceptionOrNull()?.message
            }
        }
    }

    fun updateContact(contact: Contact) {
        viewModelScope.launch { manageContactsUseCase.updateContact(contact) }
    }

    fun deleteContact(contact: Contact) {
        viewModelScope.launch { manageContactsUseCase.deleteContact(contact) }
    }

    fun clearError() { _error.value = null }
}
