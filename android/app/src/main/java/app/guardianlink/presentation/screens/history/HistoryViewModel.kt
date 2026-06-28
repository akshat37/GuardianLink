package app.guardianlink.presentation.screens.history

import androidx.lifecycle.ViewModel
import app.guardianlink.data.repository.SosRepository
import app.guardianlink.domain.model.SosEvent
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.SharingStarted
import androidx.lifecycle.viewModelScope
import javax.inject.Inject

@HiltViewModel
class HistoryViewModel @Inject constructor(
    sosRepository: SosRepository
) : ViewModel() {

    val events: StateFlow<List<SosEvent>> = sosRepository.getAllEvents()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
}
