package app.guardianlink.domain.usecase

import app.guardianlink.data.repository.ContactRepository
import app.guardianlink.domain.model.Contact
import kotlinx.coroutines.flow.Flow
import javax.inject.Inject

class ManageContactsUseCase @Inject constructor(
    private val contactRepository: ContactRepository
) {
    companion object {
        const val MAX_CONTACTS = 5
    }

    fun getContacts(): Flow<List<Contact>> = contactRepository.getAllContacts()

    suspend fun addContact(contact: Contact): Result<Unit> {
        val count = contactRepository.getCount()
        if (count >= MAX_CONTACTS) {
            return Result.failure(Exception("Maximum $MAX_CONTACTS contacts allowed"))
        }
        contactRepository.addContact(contact)
        return Result.success(Unit)
    }

    suspend fun updateContact(contact: Contact) {
        contactRepository.updateContact(contact)
    }

    suspend fun deleteContact(contact: Contact) {
        contactRepository.deleteContact(contact)
    }
}
