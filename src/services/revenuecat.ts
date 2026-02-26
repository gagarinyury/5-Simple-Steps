import { Purchases, LOG_LEVEL } from '@revenuecat/purchases-capacitor';
import { Capacitor } from '@capacitor/core';

// This will be replaced with the actual key by the developer later
const REVENUECAT_APPLE_API_KEY = 'appl_YOUR_PUBLIC_KEY_HERE';

export const initRevenueCat = async () => {
    if (!Capacitor.isNativePlatform()) {
        console.log('RevenueCat is only available on native platforms');
        return;
    }

    try {
        await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG });

        // Initialize for iOS
        if (Capacitor.getPlatform() === 'ios') {
            await Purchases.configure({ apiKey: REVENUECAT_APPLE_API_KEY });
            console.log('RevenueCat initialized for iOS');
        }
    } catch (error) {
        console.error('Failed to initialize RevenueCat:', error);
    }
};

export const checkProStatus = async (): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) return false;

    try {
        const customerInfo = await Purchases.getCustomerInfo();
        // Assuming the entitlement identifier will be called 'pro'
        return customerInfo.entitlements.active['pro'] !== undefined;
    } catch (error) {
        console.error('Error checking pro status:', error);
        return false;
    }
};

export const purchasePackage = async (packageIdentifier: string): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) {
        alert('Покупки работают только на iPhone');
        return false;
    }

    try {
        const offerings = await Purchases.getOfferings();
        if (offerings.current && offerings.current.availablePackages.length !== 0) {
            // Find the package matching the identifier (e.g., 'monthly' or 'lifetime')
            const packageToBuy = offerings.current.availablePackages.find(p => p.identifier === packageIdentifier);

            if (packageToBuy) {
                const { customerInfo } = await Purchases.purchasePackage({ aPackage: packageToBuy });
                return customerInfo.entitlements.active['pro'] !== undefined;
            } else {
                console.error(`Package ${packageIdentifier} not found`);
                return false;
            }
        }
        return false;
    } catch (error: any) {
        if (!error.userCancelled) {
            console.error('Purchase error:', error);
            alert(`Ошибка покупки: ${error.message}`);
        }
        return false;
    }
};

export const restorePurchases = async (): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) {
        alert('Восстановление работает только на iPhone');
        return false;
    }

    try {
        const customerInfo = await Purchases.restorePurchases();
        return customerInfo.entitlements.active['pro'] !== undefined;
    } catch (error: any) {
        console.error('Restore error:', error);
        alert(`Ошибка восстановления: ${error.message}`);
        return false;
    }
};
