package app.guardianlink.data.repository

import app.guardianlink.data.local.db.dao.ContactDao
import app.guardianlink.data.local.db.entities.ContactEntity
import app.guardianlink.domain.model.Contact
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class ContactRepository @Inject constructor(
    private val contactDao: ContactDao
) {
    fun getAllContacts(): Flow<List<Contact>> =
        contactDao.getAllContacts().map { list -> list.map { it.toDomain() } }

    suspend fun getAllContactsOnce(): List<Contact> =
        contactDao.getAllContactsOnce().map { it.toDomain() }

    suspend fun addContact(contact: Contact) {
        contactDao.insert(contact.toEntity())
    }

    suspend fun updateContact(contact: Contact) {
        contactDao.update(contact.toEntity())
    }

    suspend fun deleteContact(contact: Contact) {
        contactDao.delete(contact.toEntity())
    }

    suspend fun getCount(): Int = contactDao.getCount()

    private fun ContactEntity.toDomain() = Contact(
        id = id,
        name = name,
        phone = phone,
        relationship = relationship
    )

    private fun Contact.toEntity() = ContactEntity(
        id = id,
        name = name,
        phone = phone,
        relationship = relationship
    )
}
