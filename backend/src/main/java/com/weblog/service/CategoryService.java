package com.weblog.service;

import com.weblog.dto.CategoryRequest;
import com.weblog.dto.CategoryResponse;
import com.weblog.entity.Category;
import com.weblog.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAllWithArticleCount().stream()
                .map(proj -> new CategoryResponse(
                        proj.getId(),
                        proj.getName(),
                        proj.getSlug(),
                        proj.getArticleCount()
                ))
                .collect(Collectors.toList());
    }

    public CategoryResponse getById(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with id: " + id));
        List<CategoryRepository.CategoryWithCountProjection> results = categoryRepository.findAllWithArticleCount();
        long articleCount = results.stream()
                .filter(p -> p.getId().equals(id))
                .findFirst()
                .map(CategoryRepository.CategoryWithCountProjection::getArticleCount)
                .orElse(0L);
        return new CategoryResponse(category.getId(), category.getName(), category.getSlug(), articleCount);
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        if (categoryRepository.existsBySlug(request.slug())) {
            throw new IllegalArgumentException("Category slug already exists: " + request.slug());
        }
        if (categoryRepository.existsByName(request.name())) {
            throw new IllegalArgumentException("Category name already exists: " + request.name());
        }

        Category category = Category.builder()
                .name(request.name())
                .slug(request.slug())
                .build();

        category = categoryRepository.save(category);
        return new CategoryResponse(category.getId(), category.getName(), category.getSlug(), 0L);
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with id: " + id));

        // Check uniqueness if name/slug changed
        if (!category.getName().equals(request.name()) && categoryRepository.existsByName(request.name())) {
            throw new IllegalArgumentException("Category name already exists: " + request.name());
        }
        if (!category.getSlug().equals(request.slug()) && categoryRepository.existsBySlug(request.slug())) {
            throw new IllegalArgumentException("Category slug already exists: " + request.slug());
        }

        category.setName(request.name());
        category.setSlug(request.slug());

        category = categoryRepository.save(category);

        long articleCount = categoryRepository.findAllWithArticleCount().stream()
                .filter(p -> p.getId().equals(id))
                .findFirst()
                .map(CategoryRepository.CategoryWithCountProjection::getArticleCount)
                .orElse(0L);

        return new CategoryResponse(category.getId(), category.getName(), category.getSlug(), articleCount);
    }

    @Transactional
    public void delete(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with id: " + id));
        categoryRepository.delete(category);
    }
}
