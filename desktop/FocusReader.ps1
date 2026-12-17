Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Speech,WindowsBase
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class SkyKeys {
    [StructLayout(LayoutKind.Sequential)] public struct Message {
        public IntPtr Window;
        public uint Code;
        public UIntPtr Id;
        public IntPtr Data;
        public uint Time;
        public int PointX, PointY;
        public uint Private;
    }
    [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr window, int id, uint modifiers, uint key);
    [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr window, int id);
    [DllImport("user32.dll")] public static extern int GetMessage(out Message message, IntPtr window, uint min, uint max);
}
'@
function Read-Focus {
    $item = [System.Windows.Automation.AutomationElement]::FocusedElement
    if (!$item) { return '未读到焦点。请按 Tab 后重试。' }
    $current = $item.Current
    if ($current.IsPassword -or $current.ControlType.ProgrammaticName -notmatch '^ControlType\.(Button|RadioButton|CheckBox|ListItem|TabItem|MenuItem|Hyperlink|Text|ComboBox)$') {
        return '当前是输入区或未支持的控件，不读取内容。'
    }
    $label = $current.Name
    if ($label -match '密码|验证码|身份证|银行卡|\d{7}|@|password|passcode') { return '可能包含敏感信息，不朗读。' }
    if (!$label) { $label = '未命名' }
    $line = $current.LocalizedControlType + '，' + $label.Substring(0, [Math]::Min(180, $label.Length))
    $pattern = $null
    if ($item.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern, [ref]$pattern)) {
        $line += @('，未选中','，已选中','，部分选中')[[int]$pattern.Current.ToggleState]
    } elseif ($item.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$pattern)) {
        if ($pattern.Current.IsSelected) { $line += '，已选中' } else { $line += '，未选中' }
    }
    if (!$current.IsEnabled) { $line += '，不可用' }
    return $line
}
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
$registered = @()
try {
    $chinese = $voice.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'zh-*' } | Select-Object -First 1
    if ($chinese) { $voice.SelectVoice($chinese.VoiceInfo.Name) } else { Write-Warning '未找到中文语音。请先安装中文语音包。' }
    foreach ($id in 1..3) {
        if (![SkyKeys]::RegisterHotKey([IntPtr]::Zero, $id, 0x4006, 0x76 + $id)) { throw '快捷键冲突，请关闭冲突程序再试。' }
        $registered += $id
    }
    Write-Host 'Ctrl + Shift + F8 朗读，F9 停止，F10 退出。'
    $message = New-Object 'SkyKeys+Message'
    while ([SkyKeys]::GetMessage([ref]$message, [IntPtr]::Zero, 0x312, 0x312) -gt 0) {
        $voice.SpeakAsyncCancelAll()
        if ($message.Id.ToUInt32() -eq 3) { break }
        if ($message.Id.ToUInt32() -eq 1) {
            try { $text = Read-Focus } catch { $text = '控件不可用，请重新定位。' }
            [void]$voice.SpeakAsync($text)
        }
    }
} finally {
    foreach ($id in $registered) { [void][SkyKeys]::UnregisterHotKey([IntPtr]::Zero, $id) }
    $voice.Dispose()
}
