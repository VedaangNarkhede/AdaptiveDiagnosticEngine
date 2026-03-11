"""
Adaptive Engine — Core Psychometric Functions

Implements:
  • 2-Parameter Logistic (2PL) Item Response Theory model
  • Fisher Information for item selection
  • Bayesian Expected A Posteriori (EAP) ability estimation
  • Stopping criteria
"""

import numpy as np
from scipy import stats


# ── Scale Conversion ───────────────────────────────────────────────────────────

def external_to_internal(val: float) -> float:
    """Map external difficulty (0.1 to 1.0) to standard IRT scale (-3.0 to +3.0)"""
    return (val - 0.5) * 6.0

def internal_to_external(val: float) -> float:
    """Map standard IRT scale (-3.0 to +3.0) to external difficulty (0.1 to 1.0)"""
    return (val / 6.0) + 0.5


# ── 2PL Model ────────────────────────────────────────────────────────────────

def probability_2pl(theta: float, a: float, b: float) -> float:
    """
    2-Parameter Logistic probability of a correct response.

    P(θ) = 1 / (1 + exp(-a(θ - b)))

    Args:
        theta: Student ability (latent trait)
        a: Item discrimination
        b: Item difficulty
    Returns:
        Probability of correct answer ∈ (0, 1)
    """
    exponent = -a * (theta - b)
    # Clip to avoid overflow
    exponent = np.clip(exponent, -700, 700)
    return 1.0 / (1.0 + np.exp(exponent))


# ── Fisher Information ───────────────────────────────────────────────────────

def fisher_information(theta: float, a: float, b: float) -> float:
    """
    Item information function for the 2PL model.

    I(θ) = a² · P(θ) · (1 − P(θ))

    Higher information → the item is more useful for estimating
    ability near the current θ estimate.

    Args:
        theta: Current ability estimate
        a: Item discrimination
        b: Item difficulty
    Returns:
        Information value ≥ 0
    """
    p = probability_2pl(theta, a, b)
    return (a ** 2) * p * (1.0 - p)


# ── Item Selection ───────────────────────────────────────────────────────────

def select_next_item(
    theta_internal: float,
    items: list[dict],
    asked_ids: set[str],
    top_n: int = 5,
    exposure_penalty: float = 0.05,
) -> dict | None:
    """
    Select the next item using the Randomesque method to control exposure.

    Args:
        theta_internal: Current ability estimate on internal IRT scale (-3 to +3)
        items: List of item dicts
        asked_ids: Set of already-asked item _id strings
        top_n: Number of top items to randomly select from
        exposure_penalty: Penalty weight for frequently used items
    Returns:
        The chosen item dict, or None
    """
    eligible_items = []

    for item in items:
        item_id = str(item["_id"])
        if item_id in asked_ids:
            continue

        a = item["discrimination"]
        b_ext = item["difficulty"]
        b_int = external_to_internal(b_ext)
        exp_count = item.get("exposure_count", 0)

        info = fisher_information(theta_internal, a, b_int)
        
        # Apply exposure penalty
        adjusted_info = info / (1.0 + exp_count * exposure_penalty)
        
        eligible_items.append((adjusted_info, item))

    if not eligible_items:
        return None

    # Sort descending by adjusted information
    eligible_items.sort(key=lambda x: x[0], reverse=True)
    
    # Take top N
    top_candidates = [item for info, item in eligible_items[:top_n]]
    
    # Randomly pick one
    import random
    return random.choice(top_candidates)


# ── Bayesian EAP Estimation ─────────────────────────────────────────────────

def compute_eap(
    responses: list[dict],
    prior_mu: float = 0.0,
    prior_sigma: float = 1.0,
    n_points: int = 81,
    theta_range: tuple[float, float] = (-4.0, 4.0),
) -> tuple[float, float]:
    """
    Bayesian Expected A Posteriori (EAP) ability estimation.

    Steps:
      1. Create a quadrature grid over θ.
      2. At each grid point, compute the likelihood of observed responses.
      3. Multiply by the prior density N(prior_mu, prior_sigma²).
      4. Normalise to get the posterior distribution.
      5. θ̂ = E[θ|data], SE = sqrt(Var[θ|data]).

    This method is numerically stable even when all responses are
    correct or all are incorrect (unlike MLE).

    Args:
        responses: List of dicts with keys 'discrimination', 'difficulty', 'is_correct'
        prior_mu: Prior mean for ability (default 0)
        prior_sigma: Prior standard deviation (default 1)
        n_points: Number of quadrature points
        theta_range: Range of θ values to evaluate
    Returns:
        (theta_hat, standard_error)
    """
    if not responses:
        return prior_mu, prior_sigma

    # Quadrature grid
    thetas = np.linspace(theta_range[0], theta_range[1], n_points)

    # Prior: standard normal density at each grid point
    prior = stats.norm.pdf(thetas, loc=prior_mu, scale=prior_sigma)

    # Likelihood: product of P or (1-P) for each response
    log_likelihood = np.zeros(n_points)

    for resp in responses:
        a = resp["discrimination"]
        b = resp["difficulty"]
        correct = resp["is_correct"]

        p = probability_2pl(thetas, a, b)
        # Clip to avoid log(0)
        p = np.clip(p, 1e-15, 1.0 - 1e-15)

        if correct:
            log_likelihood += np.log(p)
        else:
            log_likelihood += np.log(1.0 - p)

    # Posterior ∝ likelihood × prior
    # Work in log space for numerical stability
    log_posterior = log_likelihood + np.log(prior + 1e-300)

    # Normalize (shift for numerical stability before exp)
    log_posterior -= np.max(log_posterior)
    posterior = np.exp(log_posterior)

    # Normalize to get proper density
    total = np.trapezoid(posterior, thetas)
    if total <= 0:
        return prior_mu, prior_sigma

    posterior /= total

    # EAP: expected value
    theta_hat = np.trapezoid(thetas * posterior, thetas)

    # Standard Error: sqrt of variance
    variance = np.trapezoid((thetas - theta_hat) ** 2 * posterior, thetas)
    std_error = np.sqrt(max(variance, 1e-10))

    return float(theta_hat), float(std_error)


# ── Stopping Criteria ────────────────────────────────────────────────────────

def should_stop(
    std_error: float,
    n_asked: int,
    target_se: float,
    max_questions: int,
) -> bool:
    """
    Determines whether the test should terminate.

    Stops when:
      • Standard error falls below target threshold, OR
      • Maximum number of questions has been reached.

    Args:
        std_error: Current standard error of the ability estimate
        n_asked: Number of questions already answered
        target_se: Target standard error threshold
        max_questions: Maximum allowed questions
    Returns:
        True if the test should stop
    """
    if n_asked >= max_questions:
        return True
    if std_error <= target_se:
        return True
    return False
