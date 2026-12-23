param(
  [string]$ScriptPath = (Join-Path $PSScriptRoot 'narration_beats.json'),
  [string]$OutDir = (Join-Path $PSScriptRoot 'audio')
)
Add-Type -AssemblyName System.Speech
$data = Get-Content -Raw -Encoding UTF8 $ScriptPath | ConvertFrom-Json
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
Get-ChildItem -Path $OutDir -Filter '*.wav' -ErrorAction SilentlyContinue | Remove-Item -Force
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(44100, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($beat in $data.beats) {
  $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $synth.SelectVoice($data.voice)
  $synth.Rate = [int]$data.rate
  $synth.Volume = 100
  $path = Join-Path $OutDir ($beat.id + '.wav')
  $synth.SetOutputToWaveFile($path, $fmt)
  $synth.Speak($beat.text)
  $synth.SetOutputToNull()
  $synth.Dispose()
  Write-Output ("wrote " + $beat.id)
}
