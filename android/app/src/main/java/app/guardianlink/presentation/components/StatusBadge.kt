package app.guardianlink.presentation.components

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.guardianlink.presentation.screens.home.ShiftState
import app.guardianlink.presentation.theme.*

@Composable
fun StatusBadge(shiftState: ShiftState) {
    val (text, color) = when (shiftState) {
        ShiftState.IDLE -> "Off Shift" to GreyText
        ShiftState.ON_SHIFT -> "On Shift" to Green500
        ShiftState.SOS_ACTIVE -> "SOS ACTIVE" to Red700
        ShiftState.RESOLVED -> "Resolved" to Amber700
    }

    Surface(
        color = color.copy(alpha = 0.2f),
        shape = MaterialTheme.shapes.small
    ) {
        Text(
            text = text,
            color = color,
            fontSize = 12.sp,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
        )
    }
}
