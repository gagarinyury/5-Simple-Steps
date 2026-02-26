// Removes the native iOS keyboard toolbar (up/down/done buttons)
// that WKWebView adds above the keyboard by default.
import WebKit

extension WKWebView {
    override open var inputAccessoryView: UIView? {
        return nil
    }
}
