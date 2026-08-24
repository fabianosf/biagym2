class NotificationService:
    @staticmethod
    def create_notification(user, title, message, type='sistema', reference_id=None):
        """Create a notification for a user"""
        from .models import Notification
        
        notification = Notification.objects.create(
            user=user,
            title=title,
            message=message,
            type=type,
            reference_id=reference_id
        )
        
        return notification
    
    @staticmethod
    def mark_as_read(notification_id):
        """Mark notification as read"""
        from .models import Notification
        from django.utils import timezone
        
        try:
            notification = Notification.objects.get(id=notification_id)
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save()
            return notification
        except Notification.DoesNotExist:
            return None
    
    @staticmethod
    def mark_all_as_read(user):
        """Mark all notifications as read for a user"""
        from .models import Notification
        from django.utils import timezone
        
        count = Notification.objects.filter(
            user=user,
            is_read=False
        ).update(is_read=True, read_at=timezone.now())
        
        return count
    
    @staticmethod
    def send_bulk_notification(user_ids, title, message, type='sistema', reference_id=None):
        """Send notification to multiple users"""
        from .models import Notification
        from apps.users.models import User
        
        users = User.objects.filter(id__in=user_ids)
        
        notifications = []
        for user in users:
            notifications.append(Notification(
                user=user,
                title=title,
                message=message,
                type=type,
                reference_id=reference_id
            ))
        
        return Notification.objects.bulk_create(notifications)