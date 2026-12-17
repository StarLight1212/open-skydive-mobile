#import <AppKit/AppKit.h>
#import <AVFoundation/AVFoundation.h>
#import <Carbon/Carbon.h>

static AVSpeechSynthesizer *speaker;

static id attribute(AXUIElementRef element, CFStringRef name) {
    CFTypeRef value = NULL;
    if (AXUIElementCopyAttributeValue(element, name, &value) != kAXErrorSuccess) return nil;
    return CFBridgingRelease(value);
}

static NSString *text(AXUIElementRef element, CFStringRef name) {
    id value = attribute(element, name);
    return [value isKindOfClass:NSString.class] ? value : @"";
}

static NSString *describeFocus(void) {
    if (!AXIsProcessTrusted()) return @"没有辅助功能权限。请检查系统设置，隐私与安全性，辅助功能。";
    AXUIElementRef system = AXUIElementCreateSystemWide();
    AXUIElementSetMessagingTimeout(system, 1);
    __attribute__((objc_precise_lifetime)) id item = attribute(system, kAXFocusedUIElementAttribute);
    CFRelease(system);
    AXUIElementRef element = (__bridge AXUIElementRef)item;
    if (!element || CFGetTypeID(element) != AXUIElementGetTypeID()) return @"未读到焦点，请用 Tab 移到控件后再试。";
    NSString *role = text(element, kAXRoleAttribute);
    NSArray *allowed = @[@"AXButton", @"AXCheckBox", @"AXRadioButton", @"AXPopUpButton", @"AXMenuItem", @"AXStaticText", @"AXLink", @"AXSlider"];
    if (![allowed containsObject:role] || [text(element, kAXSubroleAttribute) isEqual:@"AXSecureTextField"]) return @"当前是输入区或未支持的控件，不读取内容。";
    NSString *title = text(element, kAXTitleAttribute);
    NSString *label = title.length ? title : text(element, kAXDescriptionAttribute);
    NSMutableArray *parts = [NSMutableArray arrayWithObjects:text(element, kAXRoleDescriptionAttribute), label, nil];
    if ([@[@"AXStaticText", @"AXPopUpButton"] containsObject:role]) {
        NSString *value = text(element, kAXValueAttribute);
        if (![value isEqual:label]) [parts addObject:value];
    } else if ([@[@"AXCheckBox", @"AXRadioButton"] containsObject:role]) {
        NSNumber *value = attribute(element, kAXValueAttribute);
        if ([value isKindOfClass:NSNumber.class]) [parts addObject:value.intValue == 0 ? @"未选中" : value.intValue == 1 ? @"已选中" : @"部分选中"];
    }
    if ([attribute(element, kAXEnabledAttribute) isEqual:@NO]) [parts addObject:@"不可用"];
    [parts removeObject:@""];
    NSString *line = [parts componentsJoinedByString:@"，"];
    if (!line.length) return @"控件没有可读名称。";
    if ([line rangeOfString:@"密码|验证码|身份证|银行卡|[0-9]{7}|@|password|passcode" options:NSRegularExpressionSearch | NSCaseInsensitiveSearch].location != NSNotFound) return @"可能包含敏感信息，不朗读。";
    return [line substringToIndex:MIN(line.length, 180)];
}

static OSStatus handleKey(EventHandlerCallRef handler, EventRef event, void *context) {
    @autoreleasepool {
        EventHotKeyID key;
        OSStatus status = GetEventParameter(event, kEventParamDirectObject, typeEventHotKeyID, NULL, sizeof(key), NULL, &key);
        if (status != noErr || key.signature != 'SKYR') return eventNotHandledErr;
        [speaker stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
        if (key.id == 1) {
            AVSpeechUtterance *speech = [AVSpeechUtterance speechUtteranceWithString:describeFocus()];
            speech.voice = [AVSpeechSynthesisVoice voiceWithLanguage:@"zh-CN"];
            [speaker speakUtterance:speech];
        }
        if (key.id == 3) [NSApp stop:nil];
        return noErr;
    }
}

int main(void) {
    @autoreleasepool {
        [[NSApplication sharedApplication] setActivationPolicy:NSApplicationActivationPolicyAccessory];
        speaker = [AVSpeechSynthesizer new];
        EventTypeSpec type = {kEventClassKeyboard, kEventHotKeyPressed};
        if (InstallApplicationEventHandler(handleKey, 1, &type, NULL, NULL) != noErr) return 1;
        UInt32 codes[] = {kVK_F8, kVK_F9, kVK_F10};
        EventHotKeyRef keys[3];
        for (UInt32 index = 0; index < 3; index++) {
            EventHotKeyID identifier = {'SKYR', index + 1};
            if (RegisterEventHotKey(codes[index], controlKey | shiftKey, identifier, GetApplicationEventTarget(), 0, &keys[index]) != noErr) {
                puts("快捷键注册失败，请检查快捷键冲突。");
                return 1;
            }
        }
        puts("Control + Shift + F8 读当前控件，F9 停止，F10 退出。");
        [NSApp run];
        for (int index = 0; index < 3; index++) UnregisterEventHotKey(keys[index]);
        return 0;
    }
}
