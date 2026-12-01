package hre.dev.springboot_backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import hre.dev.springboot_backend.logging.RequestLoggingInterceptor;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final RateLimitInterceptor rateLimitInterceptor;
    private final RequestLoggingInterceptor requestLoggerInterceptor;
    private final String[] allowedOrigins;

    public WebMvcConfig(
            RateLimitInterceptor rateLimitInterceptor,
            RequestLoggingInterceptor requestLoggerInterceptor,
            @Value("${cors.allowed-origins}") String[] allowedOrigins) {
        this.rateLimitInterceptor = rateLimitInterceptor;
        this.requestLoggerInterceptor = requestLoggerInterceptor;
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(requestLoggerInterceptor)
            .addPathPatterns("/api/**")
            .excludePathPatterns("/actuator/**")
            .order(Ordered.HIGHEST_PRECEDENCE);

        registry.addInterceptor (rateLimitInterceptor)
        .addPathPatterns("/api/**");
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .exposedHeaders("X-RateLimit-Remaining", "X-RateLimit-Retry-After-Seconds");
    }
}