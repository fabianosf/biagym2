from drf_spectacular.extensions import OpenApiAuthenticationExtension


class CookieAuthScheme(OpenApiAuthenticationExtension):
    target_class = 'apps.users.jwt_cookies.DualJWTCookieAuthentication'
    name = ['adminCookie', 'studentCookie', 'bearerAuth']

    def get_security_requirement(self, auto_schema):
        return [{name: []} for name in self.name]

    def get_security_definition(self, auto_schema):
        from .jwt_cookies import ADMIN_ACCESS, STUDENT_ACCESS
        return [
            {'type': 'apiKey', 'in': 'cookie', 'name': ADMIN_ACCESS},
            {'type': 'apiKey', 'in': 'cookie', 'name': STUDENT_ACCESS},
            {'type': 'http', 'scheme': 'bearer', 'bearerFormat': 'JWT'},
        ]
