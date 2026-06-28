package app.guardianlink.presentation.components

import androidx.compose.animation.core.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.guardianlink.presentation.theme.*

@Composable
fun SosButton(
    onSosTrigger: () -> Unit,
    onSosCancel: () -> Unit,
    countdownSeconds: Int,
    isActive: Boolean,
    enabled: Boolean,
    modifier: Modifier = Modifier
) {
    val haptic = LocalHapticFeedback.current
    val isCounting = countdownSeconds in 1..3

    val scale by animateFloatAsState(
        targetValue = if (isCounting) 1.05f else 1.0f,
        animationSpec = if (isCounting) infiniteRepeatable(
            animation = tween(500),
            repeatMode = RepeatMode.Reverse
        ) else tween(300),
        label = "sos_scale"
    )

    LaunchedEffect(countdownSeconds) {
        if (isCounting) haptic.performHapticFeedback(HapticFeedbackType.LongPress)
    }

    Box(
        modifier = modifier
            .requiredSize(120.dp)
            .scale(scale)
            .semantics {
                contentDescription = "Emergency SOS button. Tap to send emergency alert to family."
            },
        contentAlignment = Alignment.Center
    ) {
        Button(
            onClick = {
                when {
                    isActive -> Unit
                    isCounting -> onSosCancel()
                    else -> onSosTrigger()
                }
            },
            modifier = Modifier.fillMaxSize(),
            shape = CircleShape,
            enabled = enabled,
            colors = ButtonDefaults.buttonColors(
                containerColor = if (isActive) Green500 else Red700,
                disabledContainerColor = Grey800
            ),
            contentPadding = PaddingValues(0.dp)
        ) {
            Text(
                text = when {
                    isActive -> "✓ SENT"
                    countdownSeconds in 1..3 -> countdownSeconds.toString()
                    else -> "SOS"
                },
                fontSize = if (countdownSeconds in 1..3) 36.sp else 32.sp,
                fontWeight = FontWeight.ExtraBold,
                color = White
            )
        }
    }
}
