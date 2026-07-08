import { useRef, useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { MaterialIcons } from '@expo/vector-icons';

// Escapes values embedded inside the HTML/JS string
function safe(v) {
  return String(v ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/</g, '\\u003c');
}

function buildHtml({ razorpayOrderId, keyId, amount, userName, userEmail, userPhone }) {
  const paise = Math.round(amount * 100);
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
  <title>Secure Payment</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, sans-serif; background: #f9f9f9;
           display: flex; align-items: center; justify-content: center;
           min-height: 100vh; flex-direction: column; gap: 12px; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e5e7eb;
               border-top-color: #111827; border-radius: 50%;
               animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    p { color: #6b7280; font-size: 14px; }
  </style>
</head>
<body>
  <div class="spinner"></div>
  <p>Opening payment...</p>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    function postMsg(obj) {
      try { window.ReactNativeWebView.postMessage(JSON.stringify(obj)); } catch(e) {}
    }

    window.onload = function() {
      var rzp = new Razorpay({
        key: "${safe(keyId)}",
        amount: "${paise}",
        currency: "INR",
        name: "ShopApp",
        description: "Order Payment",
        order_id: "${safe(razorpayOrderId)}",
        prefill: {
          name: "${safe(userName)}",
          email: "${safe(userEmail)}",
          contact: "${safe(userPhone)}"
        },
        theme: { color: "#000000" },
        handler: function(response) {
          postMsg({ type: "SUCCESS", data: response });
        },
        modal: {
          ondismiss: function() {
            postMsg({ type: "CANCEL" });
          }
        }
      });
      rzp.on("payment.failed", function(response) {
        postMsg({ type: "FAILURE", error: response.error });
      });
      rzp.open();
    };
  </script>
</body>
</html>`;
}

export default function RazorpayWebCheckout({
  visible,
  razorpayOrderId,
  keyId,
  amount,
  userName,
  userEmail,
  userPhone,
  onSuccess,
  onFailure,
  onCancel,
}) {
  const [loading, setLoading] = useState(true);
  const [webError, setWebError] = useState(false);
  const settled = useRef(false);

  // Reset flags every time the modal opens
  useEffect(() => {
    if (visible) {
      setLoading(true);
      setWebError(false);
      settled.current = false;
    }
  }, [visible]);

  const settle = (fn) => {
    if (settled.current) return;
    settled.current = true;
    fn();
  };

  const handleMessage = (e) => {
    let msg;
    try { msg = JSON.parse(e.nativeEvent.data); } catch { return; }

    if (msg.type === 'SUCCESS') {
      settle(() => onSuccess(msg.data));
    } else if (msg.type === 'CANCEL') {
      settle(() => onCancel());
    } else if (msg.type === 'FAILURE') {
      settle(() => onFailure(msg.error));
    }
  };

  const handleClose = () => {
    Alert.alert(
      'Cancel Payment',
      'Are you sure you want to cancel the payment?',
      [
        { text: 'Continue Payment', style: 'cancel' },
        { text: 'Cancel', style: 'destructive', onPress: () => settle(() => onCancel()) },
      ]
    );
  };

  const html = visible
    ? buildHtml({ razorpayOrderId, keyId, amount: amount || 0, userName, userEmail, userPhone })
    : '<html><body></body></html>';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          paddingHorizontal: 16, paddingVertical: 14,
          borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
        }}>
          <View style={{ width: 10, height: 20, borderRadius: 4, backgroundColor: '#22C55E', marginRight: 8 }} />
          <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: '#111827' }}>
            Secure Payment
          </Text>
          <MaterialIcons name="lock" size={14} color="#22C55E" style={{ marginRight: 4 }} />
          <Text style={{ fontSize: 11, color: '#6B7280', marginRight: 12 }}>256-bit SSL</Text>
          <TouchableOpacity onPress={handleClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <MaterialIcons name="close" size={22} color="#374151" />
          </TouchableOpacity>
        </View>

        {/* Loading overlay */}
        {loading && !webError && (
          <View style={{
            position: 'absolute', top: 56, left: 0, right: 0, bottom: 0,
            justifyContent: 'center', alignItems: 'center',
            backgroundColor: '#fff', zIndex: 10,
          }}>
            <ActivityIndicator size="large" color="#111827" />
            <Text style={{ marginTop: 12, color: '#6B7280', fontSize: 14 }}>
              Loading payment gateway...
            </Text>
          </View>
        )}

        {/* Error state */}
        {webError && (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 12 }}>
            <MaterialIcons name="wifi-off" size={48} color="#D1D5DB" />
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
              No Internet Connection
            </Text>
            <Text style={{ fontSize: 13, color: '#6B7280', textAlign: 'center' }}>
              A stable internet connection is required to process payments.
            </Text>
            <TouchableOpacity
              onPress={() => settle(() => onCancel())}
              style={{ marginTop: 8, backgroundColor: '#111827', borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 }}
            >
              <Text style={{ color: '#fff', fontWeight: '600' }}>Go Back</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* WebView */}
        {!webError && (
          <WebView
            key={razorpayOrderId}
            source={{ html, baseUrl: 'https://api.razorpay.com' }}
            onMessage={handleMessage}
            onLoadEnd={() => setLoading(false)}
            onError={() => { setLoading(false); setWebError(true); }}
            onHttpError={() => { setLoading(false); setWebError(true); }}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['*']}
            mixedContentMode="always"
            style={{ flex: 1 }}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}
