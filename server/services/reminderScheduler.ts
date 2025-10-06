import cron from 'node-cron';
import { storage } from '../storage';
import { sendPaymentReminderEmail } from './emailService';

export function initPaymentReminderScheduler() {
  console.log('📅 Initializing Payment Reminder Scheduler...');
  
  cron.schedule('0 9 * * *', async () => {
    console.log('🔔 Running scheduled payment reminders check...');
    
    try {
      const subscriptionsNeedingReminder = await storage.getSubscriptionsNeedingReminder(3);
      
      console.log(`Found ${subscriptionsNeedingReminder.length} subscriptions needing reminders`);
      
      let successCount = 0;
      let errorCount = 0;
      
      for (const { subscription, service, user } of subscriptionsNeedingReminder) {
        try {
          const nextPaymentDate = new Date(subscription.nextPaymentDate);
          const cutoffDate = new Date(nextPaymentDate);
          cutoffDate.setDate(cutoffDate.getDate() + (service.gracePeriodDays || 3));
          
          const formatCurrency = (amount: string | number) => {
            const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
            return new Intl.NumberFormat('es-CO', {
              style: 'currency',
              currency: 'COP',
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            }).format(numAmount);
          };
          
          await sendPaymentReminderEmail(
            user.email,
            user.fullName,
            service.name,
            nextPaymentDate.toISOString(),
            cutoffDate.toISOString(),
            formatCurrency(subscription.totalAmount),
            parseInt(subscription.id)
          );
          
          successCount++;
          console.log(`✅ Sent reminder to ${user.email} for subscription ${subscription.subscriptionCode}`);
        } catch (error) {
          errorCount++;
          console.error(`❌ Failed to send reminder for subscription ${subscription.subscriptionCode}:`, error);
        }
      }
      
      console.log(`🔔 Payment reminders completed: ${successCount} sent, ${errorCount} failed`);
    } catch (error) {
      console.error('❌ Error in payment reminder scheduler:', error);
    }
  }, {
    timezone: "America/Bogota"
  });
  
  console.log('✅ Payment Reminder Scheduler initialized (runs daily at 9:00 AM Colombia time)');
}

export function testPaymentReminders() {
  console.log('🧪 Testing payment reminders immediately...');
  
  return (async () => {
    try {
      const subscriptionsNeedingReminder = await storage.getSubscriptionsNeedingReminder(3);
      
      console.log(`Found ${subscriptionsNeedingReminder.length} subscriptions needing reminders`);
      
      if (subscriptionsNeedingReminder.length === 0) {
        console.log('ℹ️ No subscriptions need reminders at this time');
        return;
      }
      
      for (const { subscription, service, user } of subscriptionsNeedingReminder) {
        console.log(`\nSubscription: ${subscription.subscriptionCode}`);
        console.log(`User: ${user.fullName} (${user.email})`);
        console.log(`Service: ${service.name}`);
        console.log(`Next Payment: ${new Date(subscription.nextPaymentDate).toLocaleDateString('es-CO')}`);
        console.log(`Amount: ${subscription.totalAmount}`);
      }
    } catch (error) {
      console.error('❌ Error testing payment reminders:', error);
    }
  })();
}
