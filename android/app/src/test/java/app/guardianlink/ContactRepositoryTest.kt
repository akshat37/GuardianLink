package app.guardianlink

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import app.guardianlink.data.local.db.AppDatabase
import app.guardianlink.data.local.db.dao.ContactDao
import app.guardianlink.data.local.db.entities.ContactEntity
import app.guardianlink.data.repository.ContactRepository
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.test.runTest
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@OptIn(ExperimentalCoroutinesApi::class)
@RunWith(RobolectricTestRunner::class)
class ContactRepositoryTest {

    private lateinit var database: AppDatabase
    private lateinit var contactDao: ContactDao
    private lateinit var repository: ContactRepository

    @Before
    fun setUp() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        database = Room.inMemoryDatabaseBuilder(context, AppDatabase::class.java)
            .allowMainThreadQueries()
            .build()
        contactDao = database.contactDao()
        repository = ContactRepository(contactDao)
    }

    @After
    fun tearDown() {
        database.close()
    }

    @Test
    fun `insert and retrieve contact`() = runTest {
        val contact = app.guardianlink.domain.model.Contact("id1", "Amit", "9111111111", "Father")
        repository.addContact(contact)

        val contacts = repository.getAllContactsOnce()
        assertEquals(1, contacts.size)
        assertEquals("Amit", contacts[0].name)
        assertEquals("9111111111", contacts[0].phone)
    }

    @Test
    fun `delete contact`() = runTest {
        val contact = app.guardianlink.domain.model.Contact("id2", "Priya", "9222222222", "Wife")
        repository.addContact(contact)
        repository.deleteContact(contact)

        val contacts = repository.getAllContactsOnce()
        assertTrue(contacts.isEmpty())
    }

    @Test
    fun `update contact`() = runTest {
        val contact = app.guardianlink.domain.model.Contact("id3", "Raj", "9333333333", "Brother")
        repository.addContact(contact)

        val updated = contact.copy(name = "Rajesh")
        repository.updateContact(updated)

        val contacts = repository.getAllContactsOnce()
        assertEquals("Rajesh", contacts[0].name)
    }

    @Test
    fun `getCount returns correct number`() = runTest {
        repository.addContact(app.guardianlink.domain.model.Contact("id4", "A", "9444444444", null))
        repository.addContact(app.guardianlink.domain.model.Contact("id5", "B", "9555555555", null))

        val count = repository.getCount()
        assertEquals(2, count)
    }

    @Test
    fun `getAllContactsOnce returns all contacts`() = runTest {
        repository.addContact(app.guardianlink.domain.model.Contact("id6", "C", "9666666666", "Friend"))
        repository.addContact(app.guardianlink.domain.model.Contact("id7", "D", "9777777777", "Sibling"))
        repository.addContact(app.guardianlink.domain.model.Contact("id8", "E", "9888888888", "Mother"))

        val contacts = repository.getAllContactsOnce()
        assertEquals(3, contacts.size)
    }
}
